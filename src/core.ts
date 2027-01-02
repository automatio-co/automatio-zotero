/** The API client and the list of waiting tasks. */

import { t } from './language';

export const BASE_URL = 'https://automatio.ai';
export const KEYS_URL = `${BASE_URL}/integrations?tab=api-keys`;
/** The API takes 25,000 characters; the instructions around the text need some of them. */
export const LONGEST_TEXT = 24_000;

const REQUEST_TIMEOUT_MS = 90_000;
const LONGEST_PAUSE_MS = 60_000;

/** An agent can begin with a remark about its work. The line separates that from the text for the note. */
const MARKER_RULE = 'Write a line that holds only === TEXT === directly before the text for the note. What stands above that line is not used.';
const MARKER = /^[ \t*`]*={3,}[ \t]*TEXT[ \t]*={3,}[ \t*`]*$/im;

const researchRules = () => `Research this on the web. Write the answer in Markdown for a note, in the language of the question:
- Start with the answer itself. Do not write a title, and do not describe how you worked.
- Put a link to the source next to each fact that comes from a page.
- End with the heading "## ${t('Sources')}" and a list of links to the pages you used.
- ${MARKER_RULE}`;

export const researchGoal = (question: string) => `${question}\n\n${researchRules()}`;

export type TaskStatus = 'running' | 'awaiting_input' | 'completed' | 'failed' | 'cancelled';

export interface Task {
	jobId: string;
	status: TaskStatus;
	result?: string | null;
	/** Set when the API keeps the result back, for example because the task read private mail. */
	resultWithheld?: string;
}

export interface WebPage {
	url: string;
	title?: string;
	content: string;
}

/** A call the API refused, or that got no answer (`status` is then undefined). */
export class AutomatioError extends Error {
	public constructor(message: string, public readonly status?: number) {
		super(message);
		this.name = 'AutomatioError';
	}

	/** True when the same call can work a moment later. */
	public get isPassing(): boolean {
		return this.status === undefined || this.status === 429 || this.status >= 500;
	}
}

export const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

export class AutomatioApi {
	public constructor(
		private readonly getKey: () => Promise<string>,
		private readonly baseUrl = BASE_URL,
	) {}

	private async call<T>(path: string, body?: object): Promise<T> {
		const key = (await this.getKey()).trim();
		if (!key) throw new AutomatioError(t('Add your API key first: Tools, Automatio, Set API key.'), 401);

		// Zotero gives plugins no AbortController, so a slow answer is given up on, not cut off.
		let timer: ReturnType<typeof setTimeout> | undefined;
		const tooLong = new Promise<never>((_, reject) => {
			timer = setTimeout(() => reject(new AutomatioError(t('Automatio took too long to answer. Try again.'))), REQUEST_TIMEOUT_MS);
		});
		let response: Response;
		let text: string;
		try {
			const asked = fetch(`${this.baseUrl}${path}`, {
				method: body ? 'POST' : 'GET',
				headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
				body: body ? JSON.stringify(body) : undefined,
			});
			response = await Promise.race([asked, tooLong]);
			text = await Promise.race([response.text(), tooLong]);
		} catch (error) {
			if (error instanceof AutomatioError) throw error;
			throw new AutomatioError(t('Could not reach Automatio. Check your internet connection.'));
		} finally {
			clearTimeout(timer);
		}

		let answer: any;
		try {
			answer = JSON.parse(text);
		} catch {
			answer = undefined;
		}
		if (!response.ok) {
			const said = typeof answer?.error === 'string' ? answer.error : t('Automatio answered with status {0}.', response.status);
			const action = answer?.remedy?.action;
			throw new AutomatioError(
				typeof action === 'string' ? `${said.replace(/[.!]?$/, '.')} ${action}` : said,
				response.status,
			);
		}
		if (!answer || typeof answer !== 'object') {
			throw new AutomatioError(t('Automatio sent an answer that could not be read. Try again.'), 502);
		}
		return answer as T;
	}

	/** Costs nothing: the call that tests a key. */
	public testKey(): Promise<unknown> {
		return this.call('/api/v1/me');
	}

	/** The same `requestId` again returns the task that was started the first time, never a second one. */
	public startTask(goal: string, requestId: string): Promise<Task> {
		return this.call('/api/v1/agent', { goal, idempotencyKey: requestId });
	}

	public getTask(jobId: string): Promise<Task> {
		return this.call(`/api/v1/agent/${encodeURIComponent(jobId)}`);
	}

	public async readPage(url: string): Promise<WebPage> {
		const answer = await this.call<{ data?: WebPage; error?: string; _storedFull?: object }>('/api/v1/tools/web_read_url', { url });
		if (answer._storedFull) {
			throw new AutomatioError(t('This page is too long to be handed over whole. Ask a question about it instead.'), 413);
		}
		if (!answer.data) throw new AutomatioError(answer.error ?? t('Automatio returned no page.'), 502);
		if (!answer.data.content?.trim()) throw new AutomatioError(t('This page has no text that can be read.'), 502);
		return answer.data;
	}
}

const taskLink = (jobId: string) => `[${t('Open the task in Automatio')}](${BASE_URL}/chat/${encodeURIComponent(jobId)})`;

/** A full web address from what the user typed, or undefined when it is not one. */
export function toWebAddress(text: string): string | undefined {
	const typed = text.trim();
	if (!typed || /\s/.test(typed)) return undefined;
	try {
		const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(typed) ? typed : `https://${typed}`);
		const isWeb = url.protocol === 'https:' || url.protocol === 'http:';
		return isWeb && url.hostname.includes('.') ? url.href : undefined;
	} catch {
		return undefined;
	}
}

/** A task whose result still has to arrive in a note. */
export interface WaitingTask {
	/** Made before the task starts. Sent again after a lost connection, it never starts a second task. */
	requestId: string;
	goal: string;
	title: string;
	/** Where the line stands that the result replaces: a note or a block, as the app names it. */
	place: string;
	jobId?: string;
}

export function newTask(typed: string, goal: string, place: string): WaitingTask {
	const title = typed.trim().split('\n')[0].slice(0, 120);
	return { requestId: newId(), title, goal, place };
}

function newId(): string {
	const bytes = crypto.getRandomValues(new Uint8Array(16));
	return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export const workingText = (task: WaitingTask) =>
	t('Automatio is working on this: {0}', task.title.replace(/[*_`[\]<>#\s]+/g, ' ').trim());

function textOnly(answer: string): string {
	const line = MARKER.exec(answer);
	if (!line) return answer.trim();
	return answer.slice(line.index + line[0].length).trim() || answer.slice(0, line.index).trim();
}

export function resultText(task: Task): string {
	const link = taskLink(task.jobId);
	if (task.resultWithheld) return `${t('Automatio does not hand this result to other apps.')} ${link}`;
	const result = textOnly(task.result ?? '');
	const before = result ? `${result}\n\n` : '';
	switch (task.status) {
	case 'completed':
		return result || `${t('The task ended without a written result.')} ${link}`;
	case 'awaiting_input':
		return `${before}${t('The agent needs an answer from you.')} ${link}`;
	case 'cancelled':
		return `${before}${t('The task was stopped.')} ${link}`;
	default:
		return `${before}${t('The task failed.')} ${link}`;
	}
}

/** What the notes app has to be able to do for the task list. */
export interface Host {
	load(): Promise<WaitingTask[]>;
	save(tasks: WaitingTask[]): Promise<void>;
	/** Puts `text` where the line of this task stands. With no text the line goes away. */
	deliver(task: WaitingTask, text: string): Promise<void>;
	tell(message: string): Promise<void>;
}

/** Starts tasks, follows them, and hands each result to the app. The list survives a restart. */
export class TaskKeeper {
	private waiting: WaitingTask[] = [];
	private isStopped = false;

	public constructor(
		private readonly api: AutomatioApi,
		private readonly host: Host,
		private readonly pollEveryMs = 4_000,
	) {}

	/** Goes on with the tasks that were waiting when the app was closed. */
	public async resume(): Promise<void> {
		this.waiting = [...(await this.host.load())];
		for (const task of this.waiting) void this.follow(task);
	}

	/** The caller has put the line in the note already. Resolves when the task is over. */
	public async add(task: WaitingTask): Promise<void> {
		this.waiting.push(task);
		await this.host.save(this.waiting);
		await this.follow(task);
	}

	private async follow(task: WaitingTask): Promise<void> {
		for (let failures = 0; !this.isStopped; ) {
			try {
				if (!task.jobId) {
					task.jobId = (await this.api.startTask(task.goal, task.requestId)).jobId;
					await this.host.save(this.waiting);
				}
				const answer = await this.api.getTask(task.jobId);
				if (answer.status !== 'running') return await this.end(task, resultText(answer), t('Automatio is done: {0}', task.title));
				failures = 0;
			} catch (error) {
				const message = messageOf(error);
				if (error instanceof AutomatioError && !error.isPassing) {
					if (!task.jobId) return await this.end(task, '', t('The task did not start. {0}', message));
					if (error.status === 404) {
						return await this.end(task, `${t('The result could not be read with this API key.')} ${taskLink(task.jobId)}`, message);
					}
				}
				// Offline, busy, or a key that was changed: the task goes on, so keep looking.
				if (failures++ === 0) await this.host.tell(t('{0} Your task is kept, and Automatio is asked again.', message));
			}
			const pause = Math.min(this.pollEveryMs * 2 ** failures, LONGEST_PAUSE_MS);
			await new Promise((resolve) => setTimeout(resolve, pause));
		}
	}

	/** For when the plugin is switched off. The list stays saved, so the next start goes on with it. */
	public stop(): void {
		this.isStopped = true;
	}

	private async end(task: WaitingTask, text: string, message: string): Promise<void> {
		await this.host.deliver(task, text);
		this.waiting = this.waiting.filter((other) => other !== task);
		await this.host.save(this.waiting);
		await this.host.tell(message);
	}
}
