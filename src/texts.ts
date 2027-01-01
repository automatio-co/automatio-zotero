import { Marked } from 'marked';
import { LONGEST_TEXT, researchGoal } from './core';
import { t } from './language';

/** What is sent about an item of the library. Files and your own notes are never read. */
export interface Work {
	title: string;
	creators: string;
	year: string;
	publication: string;
	doi: string;
	url: string;
	abstract: string;
}

const LONGEST_QUESTION = 2_000;
const LONGEST_ABSTRACT = 3_000;

function describe(work: Work, withAbstract: boolean): string {
	const facts = [
		work.title || 'Without a title',
		work.creators,
		work.year,
		work.publication,
		work.doi && `DOI ${work.doi}`,
		work.url,
	].filter(Boolean);
	const abstract = withAbstract && work.abstract ? `\n  Abstract: ${work.abstract.replace(/\s+/g, ' ').slice(0, LONGEST_ABSTRACT)}` : '';
	return `- ${facts.join('. ')}${abstract}`;
}

/** The works as a list. Abstracts are left out when they do not fit, and then the last works too; `left` counts those. */
export function listWorks(works: Work[], room: number): { text: string; left: number } {
	const full = works.map((work) => describe(work, true)).join('\n');
	if (full.length <= room) return { text: full, left: 0 };
	const lines: string[] = [];
	let used = 0;
	for (const work of works) {
		const line = describe(work, false);
		if (used + line.length + 1 > room) break;
		lines.push(line);
		used += line.length + 1;
	}
	return { text: lines.join('\n'), left: works.length - lines.length };
}

export function goalAbout(question: string, works: Work[]): { goal: string; left: number } {
	const asked = question.slice(0, LONGEST_QUESTION);
	const { text, left } = listWorks(works, LONGEST_TEXT - LONGEST_QUESTION - 1_000);
	return { goal: `${researchGoal(asked)}\n\nThe question is about these works from a reference library:\n${text}`, left };
}

/** Asked in the language of Zotero, because the answer comes in the language of the question. */
export const relatedQuestion = () =>
	t('Find up to ten published works that are closely related to the works below: ones they build on, and newer ones that continue or question them. For each give the title, authors, year, DOI or address, and one sentence on how it is related. List only works whose page you opened.');

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Only web links stay links, pictures become links, and HTML inside the answer is shown as text. */
const markdown = new Marked({
	renderer: {
		html: ({ text }) => escape(text),
		image: ({ href, text }) => (isWeb(href) ? `<a href="${escape(href)}">${escape(text || href)}</a>` : escape(text)),
		link({ href, tokens }) {
			const label = this.parser.parseInline(tokens);
			return isWeb(href) ? `<a href="${escape(href)}">${label}</a>` : label;
		},
	},
});

const isWeb = (address: string) => /^https?:\/\//i.test(address);

export const noteHtml = (title: string, text: string) => `<h1>${escape(title)}</h1>\n${markdown.parse(text, { async: false })}`;
