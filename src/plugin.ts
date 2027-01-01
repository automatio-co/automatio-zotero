import { AutomatioApi, BASE_URL, KEYS_URL, TaskKeeper, type WaitingTask, messageOf, newTask, researchGoal, workingText } from './core';
import { t, useLanguage } from './language';
import { type Work, goalAbout, noteHtml, relatedQuestion } from './texts';

const PLUGIN_ID = 'zotero@automatio.ai';
const WAITING = 'extensions.automatio.waiting';
/** Where the password store of Zotero keeps the key. */
const KEY_PLACE = { origin: 'chrome://automatio', httpRealm: 'API key' };
const KEY_NAME = 'automatio';

const menus: string[] = [];

const api = new AutomatioApi(
	async () => (await Services.logins.searchLoginsAsync(KEY_PLACE))[0]?.password ?? '',
	// The setting exists for the tests, which run against a stand-in on the same computer.
	String(Zotero.Prefs.get('extensions.automatio.apiUrl', true) || BASE_URL),
);

const tasks = new TaskKeeper(api, {
	load: async () => {
		try {
			return JSON.parse(String(Zotero.Prefs.get(WAITING, true) || '[]')) as WaitingTask[];
		} catch {
			return [];
		}
	},
	save: async (waiting) => Zotero.Prefs.set(WAITING, JSON.stringify(waiting), true),
	deliver,
	tell: async (message) => tell(message),
});

function tell(message: string): void {
	const window = new Zotero.ProgressWindow({ closeOnClick: true });
	window.changeHeadline('Automatio');
	window.addDescription(message);
	window.show();
	window.startCloseTimer(8_000);
}

/** Runs a command. What goes wrong is told, not lost. */
function safely(run: () => Promise<void>): void {
	run().catch((error) => {
		Zotero.logError(error);
		tell(messageOf(error));
	});
}

function ask(title: string, text: string): string {
	const typed = { value: '' };
	const isOk = Services.prompt.prompt(Zotero.getMainWindow(), title, text, typed, null, {});
	return isOk ? typed.value.trim() : '';
}

function toWork(item: ZoteroItem): Work {
	const field = (name: string) => item.getField(name, false, true) || '';
	return {
		title: field('title'),
		creators: item.getCreators().map(({ firstName, lastName }) => [firstName, lastName].filter(Boolean).join(' ')).join(', '),
		year: field('year'),
		publication: field('publicationTitle'),
		doi: field('DOI'),
		url: field('url'),
		abstract: field('abstractNote'),
	};
}

const counted = (works: unknown[]) => (works.length === 1 ? t('this item') : t('these {0} items', works.length));

const whatIsSent = (works: unknown[]) =>
	t('Sent to automatio.ai: your question, and of {0} the title, authors, year, publication, DOI, address and abstract. Your files and notes stay here.', counted(works));

interface Place {
	libraryID: number;
	parent?: ZoteroItem;
	collection?: ZoteroCollection;
}

/** Makes the note, starts the task, and lets the answer replace what the note says. */
async function research(title: string, goal: string, { libraryID, parent, collection }: Place): Promise<void> {
	if (!Zotero.Libraries.get(libraryID).editable) throw new Error(t('You cannot write notes in this library.'));
	if (!(await Services.logins.searchLoginsAsync(KEY_PLACE)).length && !(await setKey())) return;
	const note = new Zotero.Item('note');
	note.libraryID = libraryID;
	if (parent) note.parentID = parent.id;
	else if (collection) note.addToCollection(collection.id);
	const task = newTask(title, goal, '');
	note.setNote(noteHtml(task.title, workingText(task)));
	await note.saveTx();
	task.place = `${libraryID}/${note.key}`;
	tell(t('Automatio is working on it. The answer will replace the text of the new note.'));
	await tasks.add(task);
}

async function deliver(task: WaitingTask, text: string): Promise<void> {
	const [libraryID, key] = task.place.split('/');
	const note = await Zotero.Items.getByLibraryAndKeyAsync(Number(libraryID), key);
	if (!note || note.deleted) return;
	if (!text) {
		await note.eraseTx();
		return;
	}
	note.setNote(noteHtml(task.title, text));
	await note.saveTx();
}

const regular = (items: ZoteroItem[] = []) => items.filter((item) => item.isRegularItem());

async function askAbout(items: ZoteroItem[], place: Place, about: string): Promise<void> {
	if (!items.length) throw new Error(t('There is no item to ask about.'));
	const question = ask(t('Ask Automatio'), `${t('What do you want to know about {0}?', about)}\n\n${whatIsSent(items)}`);
	if (question) await start(question, question, items, place);
}

async function start(title: string, question: string, items: ZoteroItem[], place: Place): Promise<void> {
	const { goal, left } = goalAbout(question, items.map(toWork));
	if (left) tell(t('{0} items did not fit and are left out.', left));
	await research(title, goal, place);
}

/** One item gets the answer as its own note; several get a note beside them. */
function placeOf(items: ZoteroItem[]): Place {
	return items.length === 1
		? { libraryID: items[0].libraryID, parent: items[0] }
		: { libraryID: items[0].libraryID, collection: selectedCollection() };
}

function selectedCollection(): ZoteroCollection | undefined {
	const pane = Zotero.getActiveZoteroPane();
	return pane?.getSelectedCollections ? pane.getSelectedCollections()[0] : pane?.getSelectedCollection();
}

/** The collection the menu was opened on, which need not be the selected one. Zotero 8 and 9 name a single row. */
function clickedCollection(context: MenuContext): ZoteroCollection | undefined {
	const rows = context.collectionTreeRows ?? [context.collectionTreeRow];
	return rows.length === 1 && rows[0]?.isCollection() ? rows[0].ref : undefined;
}

async function setKey(): Promise<boolean> {
	const typed = { value: '' };
	const text = t('Make a key at {0}\nTick "Agent runs".', KEYS_URL);
	if (!Services.prompt.promptPassword(Zotero.getMainWindow(), t('Automatio API key'), text, typed, null, {})) return false;
	const key = typed.value.trim();
	if (!key) return false;
	await new AutomatioApi(async () => key, String(Zotero.Prefs.get('extensions.automatio.apiUrl', true) || BASE_URL)).testKey();
	for (const login of await Services.logins.searchLoginsAsync(KEY_PLACE)) Services.logins.removeLogin(login);
	const LoginInfo = Components.Constructor('@mozilla.org/login-manager/loginInfo;1', Ci.nsILoginInfo, 'init');
	await Services.logins.addLoginAsync(new LoginInfo(KEY_PLACE.origin, null, KEY_PLACE.httpRealm, KEY_NAME, key, '', ''));
	tell(t('Your API key works and is saved.'));
	return true;
}

function addMenus(rootURI: string): void {
	const icon = `${rootURI}icon48.png`;
	const item = (l10nID: string, run: (context: MenuContext) => Promise<void>, more: object = {}) => ({
		menuType: 'menuitem',
		l10nID,
		onCommand: (_event: Event, context: MenuContext) => safely(() => run(context)),
		...more,
	});
	const add = (menuID: string, target: string, entries: object[]) => {
		const id = Zotero.MenuManager.registerMenu({ menuID, pluginID: PLUGIN_ID, target, menus: entries });
		if (id) menus.push(id);
	};

	add('automatio-items', 'main/library/item', [
		{
			menuType: 'submenu',
			l10nID: 'automatio-menu',
			icon,
			onShowing: (_event: Event, context: MenuContext) => context.setVisible(regular(context.items).length > 0),
			menus: [
				item('automatio-ask-items', async ({ items }) => {
					const works = regular(items);
					await askAbout(works, placeOf(works), counted(works));
				}),
				item('automatio-related', async ({ items }) => {
					const works = regular(items);
					await start(t('Related work: {0}', works[0].getField('title')), relatedQuestion(), works, placeOf(works));
				}),
			],
		},
	]);
	add('automatio-collection', 'main/library/collection', [
		item('automatio-ask-collection', async (context) => {
			const collection = clickedCollection(context);
			if (!collection) return;
			await askAbout(regular(collection.getChildItems()), { libraryID: collection.libraryID, collection }, t('the collection "{0}"', collection.name));
		}, {
			icon,
			onShowing: (_event: Event, context: MenuContext) => context.setVisible(Boolean(clickedCollection(context))),
		}),
	]);
	add('automatio-tools', 'main/menubar/tools', [
		{
			menuType: 'submenu',
			l10nID: 'automatio-menu',
			icon,
			menus: [
				item('automatio-research', async () => {
					const question = ask(t('Research with Automatio'), t('What do you want to know? Your question is sent to automatio.ai. The answer becomes a note in My Library.'));
					if (question) await research(question, researchGoal(question), { libraryID: Zotero.Libraries.userLibraryID });
				}),
				item('automatio-key', async () => void (await setKey())),
				item('automatio-get-key', async () => Zotero.launchURL(KEYS_URL)),
			],
		},
	]);
}

export async function startup({ rootURI }: { rootURI: string }): Promise<void> {
	await Zotero.initializationPromise;
	useLanguage(Zotero.locale);
	for (const window of Zotero.getMainWindows()) onMainWindowLoad({ window });
	addMenus(rootURI);
	await tasks.resume();
}

export function onMainWindowLoad({ window }: { window: MainWindow }): void {
	window.MozXULElement.insertFTLIfNeeded('automatio.ftl');
}

export function onMainWindowUnload(): void {}

export function shutdown(): void {
	for (const id of menus.splice(0)) Zotero.MenuManager.unregisterMenu(id);
	tasks.stop();
}
