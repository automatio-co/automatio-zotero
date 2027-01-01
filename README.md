# Automatio for Zotero

English | [简体中文](README.zh-CN.md)

Ask an AI agent about the items in your [Zotero](https://www.zotero.org) library. The agent of [Automatio](https://automatio.ai) looks things up on the web, and its answer becomes a note with links to the pages it used.

![A question about an item and the note with the answer](docs/answer.png)

## What it does

| Where | Command | What you get |
| --- | --- | --- |
| Right-click one or more items | **Automatio, Ask about This…** | The answer to your question, as a note under the item. For several items the note lies in the open collection. |
| Right-click one or more items | **Automatio, Find Related Work** | Up to ten works that are closely related, with title, authors, year and link. |
| Right-click a collection | **Ask Automatio about This Collection…** | An answer about all its items, as a note in the collection. |
| **Tools, Automatio** | **Research a Question…** | An answer as a new note in My Library. |

Questions that work well: `Has this result been repeated by others?`, `Which of these studies used children?`, `Where do these papers disagree?`

A note appears at once and says that Automatio is working on it. The answer replaces that text after ten seconds to many minutes. You can close Zotero in the meantime: the plugin goes on at the next start.

## Set up

1. Download `automatio.xpi` from the [newest release](https://github.com/automatio-co/automatio-zotero/releases/latest). In Firefox, right-click the link and save it.
2. In Zotero, open **Tools, Plugins**, press the gear and choose **Install Plugin From File…**
3. Sign up at [automatio.ai](https://automatio.ai) and make a key under [Integrations, API Keys](https://automatio.ai/integrations?tab=api-keys). Tick **Agent runs**. **Max credits per job** limits what one question can spend.
4. In Zotero, choose **Tools, Automatio, Set API Key…** and paste it.

The plugin works with Zotero 8 to 11 and updates itself through Zotero. It is in English, and in Simplified Chinese when Zotero is. Translation: corrections welcome, as an issue here.

## What it costs

The plugin is free. It needs an Automatio account, which is free to open and starts with 1,000 credits, with no card. A question uses credits, depending on how much work it is. When the free ones are used up, paid plans start at $18 a month ([pricing](https://automatio.ai/pricing)).

## Limits

- The answer is written by an AI and can be wrong. Open the sources before you cite anything.
- The agent sees the title, authors, year, publication, DOI, address and abstract of an item. It does not see your PDF, your annotations or your notes, and it cannot open pages behind a paywall.
- A large collection may not fit: abstracts are left out first, then the last items. The plugin tells you how many.

## Your data

- The plugin talks to one service, `https://automatio.ai`, and only when you use a command or a question is still open. It sends your API key, your question, and the facts about the items named above.
- Automatio keeps your questions and answers in your account until you delete them: [privacy policy](https://automatio.ai/privacy), [terms](https://automatio.ai/terms-of-service).
- The key is kept in the password store of Zotero on your computer.
- The plugin has no telemetry.

## Help

Write to [support@automatio.ai](mailto:support@automatio.ai) or open an issue here. Tests: `npm test`. On every push, GitHub Actions also opens the plugin in the real Zotero 8 and 11 and works through its menus.

MIT license. The plugin contains [marked](https://github.com/markedjs/marked) (MIT).
