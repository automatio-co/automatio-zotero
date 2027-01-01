/** Works through the menus of the real Zotero for the test. The answers to the dialogs are typed by run.sh. */
const OUT = '/tmp/zotero-e2e';
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function until(what, check) {
	for (let tries = 0; tries < 120; tries++) {
		const value = await check();
		if (value) return value;
		await pause(500);
	}
	throw new Error(`Waited too long: ${what}`);
}

/** Opens the menu like a click does, and presses the entry with this label. */
async function press(window, popup, openIt, ...labels) {
	for (const label of labels) {
		const opened = new Promise((resolve) => popup.addEventListener('popupshown', resolve, { once: true }));
		if (popup.state !== 'open') {
			if (popup.parentNode.localName === 'menu') popup.parentNode.openMenu(true);
			else await openIt();
			await opened;
		}
		const entry = await until(label, () => [...popup.children].find((child) => child.label === label && !child.hidden));
		if (entry.localName === 'menu') {
			popup = entry.menupopup;
			continue;
		}
		await window.document.l10n.ready;
		// The dialog blocks, so the press must not be waited for.
		setTimeout(() => {
			entry.doCommand();
		}, 0);
		await pause(200);
		for (let open = popup; open?.localName === 'menupopup'; open = open.parentNode?.closest?.('menupopup')) open.hidePopup();
	}
}

/** The labels the menus must have in the language Zotero was started in. */
const LABELS = {
	'en-US': { key: 'Set API Key…', ask: 'Ask about This…', collection: 'Ask Automatio about This Collection…', working: 'Automatio is working on this' },
	'zh-CN': { key: '设置 API 密钥…', ask: '就所选条目提问…', collection: '用 Automatio 就此分类提问…', working: 'Automatio 正在处理' },
};

const step = (name) => IOUtils.writeUTF8(`${OUT}/step`, name);

async function run() {
	await Zotero.initializationPromise;
	const window = await until('window', () => Zotero.getMainWindow());
	const pane = await until('library', () => (window.ZoteroPane?.itemsView ? window.ZoteroPane : null));
	await pause(3000);

	const collection = new Zotero.Collection({ name: 'Standing desks' });
	await collection.saveTx();
	const add = async (title, year, DOI) => {
		const item = new Zotero.Item('journalArticle');
		item.setField('title', title);
		item.setField('date', year);
		item.setField('DOI', DOI);
		item.setField('publicationTitle', 'Journal of Examples');
		item.setCreators([{ firstName: 'Ann', lastName: 'Lee', creatorType: 'author' }]);
		item.addToCollection(collection.id);
		await item.saveTx();
		return item;
	};
	const first = await add('Standing at work: a trial', '2021', '10.1000/one');
	await add('Sitting less, moving more', '2023', '10.1000/two');
	await pane.collectionsView.selectCollection(collection.id);
	await pane.selectItem(first.id);
	await pause(1500);

	const labels = LABELS[Zotero.locale];
	const document = window.document;
	const itemMenu = document.getElementById('zotero-itemmenu');
	const toolsMenu = document.getElementById('menu_ToolsPopup');
	const collectionMenu = document.getElementById('zotero-collectionmenu');
	const noteWith = (item, text) => until(text, async () => {
		const notes = item ? Zotero.Items.get(item.getNotes()) : collection.getChildItems().filter((child) => child.isNote());
		return notes.find((note) => note.getNote().includes(text));
	});

	await step('key');
	await press(window, toolsMenu, null, 'Automatio', labels.key);
	await until('key', async () => (await Services.logins.searchLoginsAsync({ origin: 'chrome://automatio', httpRealm: 'API key' })).length);

	await step('item');
	await press(window, itemMenu, () => pane.onItemsContextMenuOpen({}, 400, 300), 'Automatio', labels.ask);
	const waiting = await noteWith(first, labels.working);
	await pane.selectItem(waiting.id);
	await step('working');
	const answered = await noteWith(first, 'The answer');
	await pause(2500);
	await step('answered');
	await pause(3000);

	await step('collection');
	await press(window, collectionMenu, () => pane.onCollectionsContextMenuOpen({}, 250, 300), labels.collection);
	const about = await noteWith(null, 'The answer');
	await step('done');
	return { locale: Zotero.locale, item: answered.getNote(), collection: about.getNote(), waiting: Zotero.Prefs.get('extensions.automatio.waiting', true) };
}

function startup() {
	run()
		.then((result) => IOUtils.writeJSON(`${OUT}/result.json`, result))
		.catch((error) => IOUtils.writeJSON(`${OUT}/result.json`, { error: `${error}\n${error.stack}` }));
}
function shutdown() {}
function install() {}
function uninstall() {}
