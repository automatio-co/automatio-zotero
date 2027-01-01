/** The texts of the plugin. The English text is the key, so a text without a translation stays readable. The menus are in addon/locale. */

const CHINESE: Record<string, string> = {
	// Dialogs and messages of Zotero
	'Ask Automatio': '向 Automatio 提问',
	'What do you want to know about {0}?': '关于{0}，你想了解什么？',
	'this item': '此条目',
	'these {0} items': '这 {0} 个条目',
	'the collection "{0}"': '分类“{0}”',
	'Sent to automatio.ai: your question, and of {0} the title, authors, year, publication, DOI, address and abstract. Your files and notes stay here.': '将发送到 automatio.ai 的内容：你的问题，以及{0}的标题、作者、年份、刊名、DOI、网址和摘要。你的文件和笔记不会发送。',
	'There is no item to ask about.': '没有可以提问的条目。',
	'{0} items did not fit and are left out.': '有 {0} 个条目超出长度限制，未包含在内。',
	'You cannot write notes in this library.': '你没有在此文库中写笔记的权限。',
	'Automatio is working on it. The answer will replace the text of the new note.': 'Automatio 正在处理。完成后，答案会替换新笔记中的文字。',
	'Related work: {0}': '相关文献：{0}',
	'Research with Automatio': '用 Automatio 研究',
	'What do you want to know? Your question is sent to automatio.ai. The answer becomes a note in My Library.': '你想了解什么？你的问题会发送到 automatio.ai，答案会成为“我的文库”中的一条笔记。',
	'Automatio API key': 'Automatio API 密钥',
	'Make a key at {0}\nTick "Agent runs".': '请在 {0} 创建密钥，\n并勾选“Agent runs”。',
	'Your API key works and is saved.': 'API 密钥可用，已保存。',
	'Add your API key first: Tools, Automatio, Set API key.': '请先填写 API 密钥：工具 → Automatio → 设置 API 密钥。',
	'Find up to ten published works that are closely related to the works below: ones they build on, and newer ones that continue or question them. For each give the title, authors, year, DOI or address, and one sentence on how it is related. List only works whose page you opened.':
		'查找最多十篇与下列文献密切相关的已发表文献：既包括它们所依据的文献，也包括延续或质疑它们的较新文献。每篇请给出标题（保留原文）、作者、年份、DOI 或网址，并用一句话说明它们之间的关系。只列出你实际打开过页面的文献。',
	// Messages and texts of a task
	'Automatio took too long to answer. Try again.': 'Automatio 响应超时，请重试。',
	'Could not reach Automatio. Check your internet connection.': '无法连接 Automatio，请检查网络。',
	'Automatio answered with status {0}.': 'Automatio 返回状态码 {0}。',
	'Automatio sent an answer that could not be read. Try again.': '无法读取 Automatio 的响应，请重试。',
	'This page is too long to be handed over whole. Ask a question about it instead.': '网页太长，无法完整取回。可以改为就这个网页提一个问题。',
	'Automatio returned no page.': 'Automatio 没有返回网页。',
	'This page has no text that can be read.': '这个网页没有可读取的文字。',
	'Automatio is working on this: {0}': 'Automatio 正在处理：{0}',
	'Automatio is done: {0}': 'Automatio 已完成：{0}',
	'Open the task in Automatio': '在 Automatio 中打开任务',
	'Automatio does not hand this result to other apps.': 'Automatio 不会把这个结果交给其他应用。',
	'The task ended without a written result.': '任务已结束，但没有文字结果。',
	'The agent needs an answer from you.': '智能体需要你的回答。',
	'The task was stopped.': '任务已停止。',
	'The task failed.': '任务失败。',
	'The task did not start. {0}': '任务未能开始。{0}',
	'The result could not be read with this API key.': '无法用这个 API 密钥读取结果。',
	'{0} Your task is kept, and Automatio is asked again.': '{0} 任务已保留，稍后会再次查询。',
	Sources: '来源',
};

let isChinese = false;

/** Zotero names the language `zh-CN`. The menus follow the same name. */
export function useLanguage(language: string | undefined): void {
	isChinese = language === 'zh-CN';
}

/** The text in the language of Zotero, with `{0}` replaced by `value`. */
export function t(text: string, value: string | number = ''): string {
	return ((isChinese && CHINESE[text]) || text).replace('{0}', () => String(value));
}
