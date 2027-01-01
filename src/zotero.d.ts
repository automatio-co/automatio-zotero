/** What the plugin uses of Zotero and of the platform under it. */
interface ZoteroItem {
	id: number;
	key: string;
	libraryID: number;
	parentID: number | false;
	deleted: boolean;
	isRegularItem(): boolean;
	isNote(): boolean;
	getField(name: string, unformatted?: boolean, includeBaseMapped?: boolean): string;
	getCreators(): { firstName?: string; lastName?: string }[];
	setNote(html: string): void;
	addToCollection(id: number): void;
	saveTx(): Promise<number>;
	eraseTx(): Promise<boolean>;
}
interface ZoteroCollection {
	id: number;
	name: string;
	libraryID: number;
	getChildItems(): ZoteroItem[];
}
interface CollectionRow {
	isCollection(): boolean;
	ref: ZoteroCollection;
}
interface MenuContext {
	collectionTreeRows?: CollectionRow[];
	collectionTreeRow?: CollectionRow;
	items?: ZoteroItem[];
	setVisible(isVisible: boolean): void;
}
interface ZoteroPane {
	getSelectedCollections?(): ZoteroCollection[];
	getSelectedCollection(): ZoteroCollection | undefined;
	selectItem(id: number): Promise<unknown>;
}
interface MainWindow extends Window {
	MozXULElement: { insertFTLIfNeeded(file: string): void };
}
declare const Zotero: {
	locale: string;
	initializationPromise: Promise<void>;
	Item: new (type: string) => ZoteroItem;
	Items: { getByLibraryAndKeyAsync(libraryID: number, key: string): Promise<ZoteroItem | false> };
	Libraries: { userLibraryID: number; get(id: number): { editable: boolean } };
	Prefs: { get(name: string, global?: boolean): unknown; set(name: string, value: string, global?: boolean): void };
	MenuManager: { registerMenu(menu: object): string | false; unregisterMenu(id: string): void };
	ProgressWindow: new (options: object) => {
		changeHeadline(text: string): void;
		addDescription(text: string): void;
		show(): void;
		startCloseTimer(ms: number): void;
	};
	getMainWindow(): MainWindow | null;
	getMainWindows(): MainWindow[];
	getActiveZoteroPane(): ZoteroPane | null;
	launchURL(url: string): void;
	logError(error: unknown): void;
};
interface Login { password: string }
declare const Services: {
	prompt: {
		prompt(window: Window | null, title: string, text: string, value: { value: string }, check: null, state: object): boolean;
		promptPassword(window: Window | null, title: string, text: string, value: { value: string }, check: null, state: object): boolean;
	};
	logins: {
		searchLoginsAsync(match: { origin: string; httpRealm: string }): Promise<Login[]>;
		addLoginAsync(login: Login): Promise<Login>;
		removeLogin(login: Login): void;
	};
};
declare const Components: { Constructor(contract: string, type: unknown, init: string): new (...values: unknown[]) => Login };
declare const Ci: { nsILoginInfo: unknown };
