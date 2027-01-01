import type { Job } from "./renderer";
import { AbstractInputSuggest, type App, Menu, Modal, Notice, Platform, PluginSettingTab, setIcon, Setting, type SettingDefinitionItem, type TFile, type TFolder } from "obsidian";
import { ASTRO_PRESETS, formatAstroSummary } from "./astro";
import { ATMOS_MODES, BLEND_MODES, CIRCADIAN_LABELS, type CircadianSlot, HARMONY_MODES, hexRgb, hslHex, rgbHex, REACT_MODES, type Rgb, ROTATE_OPTIONS, ROTATE_POOLS } from "./colors";
import { FOCUS_STYLES } from "./focus";
import type VaultscapePlugin from "./main";
import { ACCEPT, addMedia, isVideo, listMedia, mediaThumb } from "./media";
import { Preview } from "./preview";
import { DEFAULTS, MAX_IDLE, type VaultscapeSettings, type NumberKey, type OwnLook, paramOf, type SceneRule, setParam, STYLE_KEYS, styleDefaults, switchStyle, type ToggleKey, TOPO_KEYS, valuesOf } from "./settings";
import { type IndexEntry, SETTINGS_INDEX } from "./settings-index";
import { hasZoom } from "./shaders/index";
import { DITHER_MODES, FEEL_PRESETS, POS_STYLES, START_STYLES, STYLE_ABOUT, STYLE_GROUPS, STYLE_TEXT, STYLES, TINTS } from "./styles/catalogue";
import { LOOKS } from "./styles/looks";
import { FITS, isOwn, kindOf, OWN, ownStyle, pathOf } from "./styles/own";
import { rowsOf } from "./styles/params";
import { BORDER_STYLES, bestButtonText, buildStandaloneSnippet, cleanHex, cleanTheme, CONTRAST_MODES, DARK_SURFACES, decodeTheme, detectVaultscapeTheme, effectiveBgHex, effectiveH2Hex, effectiveSideHex, effectiveTextHex, encodeTheme, EXACT_ACCENT_SWATCHES, HEADING_PALETTES, isCard, LIGHT_SURFACES, MAX_NAME, type OwnTheme, READABILITY_PRESETS, readable, RIBBON_STYLES, schemeFrom, THEME_CARDS, THEME_HELPERS, THEME_STUDIO_DEFAULTS, type ThemeStudioConfig, TYPE_VOICES, VEIL_MODES, wcagContrast } from "./theme-studio";

/* One slider row. */
interface Row {
    name: string;
    desc: string;
    min: number;
    max: number;
    step: number;
    def: number;
    get: () => number;
    set: (v: number) => void;
}

interface Thumb { key: string; url: string }

/* The small pictures stay on this device, so the page opens at once. A new
 * number here makes every device draw them again. */
const THUMB_VERSION = 4;
const THUMB_STORE = "vaultscape-pictures";
const THUMB_W = 240, THUMB_H = 150;
const START = "Start here", FAVS = "Favourites", ALL = "All", MINE = "My pictures";

/* The parts of the page. */
const TABS = { style: "Style", power: "Power", reading: "Reading", effects: "Effects", auto: "Automatic", theme: "Theme" };
type Tab = keyof typeof TABS;
/* The parts of the Theme tab. */
const THEME_TABS: Record<string, string> = { cards: "Themes", reading: "Reading", colours: "Colours", layout: "Cards and icons" };

/* Asks before a file of yours goes to the bin. */
class DeleteModal extends Modal {
    constructor(app: App, private readonly file: TFile, private readonly yes: () => void) { super(app); }
    onOpen(): void {
        this.setTitle("Delete this file?");
        this.contentEl.createEl("p", { text: `"${this.file.name}" goes away from your vault, not only from this list. It goes to the bin that you chose in Settings, Files and links.` });
        const row = new Setting(this.contentEl);
        row.addButton((b) => b.setButtonText("Keep it").onClick(() => this.close()));
        row.addButton((b) => { b.setButtonText("Delete the file").onClick(() => { this.close(); this.yes(); }).buttonEl.addClass("mod-warning"); });
    }
    onClose(): void { this.contentEl.empty(); }
}

/* Shows the folders of the vault while you type. */
class FolderSuggest extends AbstractInputSuggest<TFolder> {
    constructor(app: App, private readonly input: HTMLInputElement, private readonly picked: (path: string) => void) {
        super(app, input);
    }
    protected getSuggestions(query: string): TFolder[] {
        const q = query.toLowerCase();
        return this.app.vault.getAllFolders().filter((f) => f.path.toLowerCase().includes(q));
    }
    renderSuggestion(folder: TFolder, el: HTMLElement): void { el.setText(folder.path); }
    selectSuggestion(folder: TFolder): void {
        this.input.value = folder.path;
        this.picked(folder.path);
        this.close();
    }
}

export class VaultscapeSettingTab extends PluginSettingTab {
    private group = "";
    private search = "";
    private open: Tab = "style";
    private themeOpen = "cards";
    private naming = false;      // the field for the name of a theme is open
    private readonly opened = new Set<string>();
    private preview: Preview | null = null;
    private cards: Record<string, HTMLElement> = {};
    private tabs: Record<string, HTMLElement> = {};
    private panes: Record<string, HTMLElement> = {};
    private sync: (() => void)[] = [];
    private thumbs: Record<string, Thumb> | null = null;
    private thumbsChanged = false;
    private thumbFrame = 0;
    private readonly thumbJobs = new Map<string, Job | null>();
    private thumbTimer = 0;
    private thumbList: string[] = [];
    private readonly inView = new Set<string>();
    private watcher: IntersectionObserver | null = null;
    private busyAt = 0;
    private rowId = 0;
    private topBox!: HTMLElement;
    private welcome: HTMLElement | null = null;
    private mineBox!: HTMLElement;
    private grid!: HTMLElement;
    private emptyNote!: HTMLElement;
    private filter: () => void = () => {};
    private files: Record<string, TFile> = {};
    private thumbRun = 0;
    private onMedia: () => void = () => {};
    private hint!: HTMLElement;
    private mock!: HTMLElement;
    private contrast!: HTMLElement;
    private ctl!: HTMLElement;

    constructor(app: App, private readonly plugin: VaultscapePlugin) {
        super(app, plugin);
    }

    private get s(): VaultscapeSettings { return this.plugin.settings; }
    /* Nobody chose a style yet. */
    private get isNew(): boolean { return !Object.keys(this.s.bgSaved).length; }

    hide(): void {
        this.closePreview();
        super.hide();
    }
    private closePreview(): void {
        this.preview?.stop();
        this.preview = null;
        this.thumbRun++;
        const bg = this.plugin.background;
        bg.onMedia = null;
        if (!bg.gl) bg.dropMedia();
        if (bg.hold) bg.start();   // closed before the style was ready
        this.stopThumbs();
        this.watcher?.disconnect();
        this.watcher = null;
        this.inView.clear();
    }

    private changed(): void {
        this.plugin.background.update();
        if (this.preview) this.preview.dirty = true;
        this.plugin.updateStatusBar();
        this.plugin.saveSoon();
    }
    /* Show the new values in every control, then draw and save. */
    private refresh(): void {
        this.sync.forEach((f) => f());
        this.changed();
    }

    /* Obsidian before version 1.13 calls this. */
    display(): void { this.draw(this.containerEl); }

    /* Obsidian 1.13 and later: the whole page is one row that draws itself. The
     * second group never shows. It tells the search of Obsidian what is on the page. */
    getSettingDefinitions(): SettingDefinitionItem[] {
        return [
            { type: "group", cls: "vaultscape-page", items: [{ name: "Vaultscape", searchable: false, render: (row) => {
                row.settingEl.removeClass("setting-item");
                this.draw(row.settingEl);
            } }] },
            { type: "group", id: "vaultscape-index", cls: "vaultscape-index", items: SETTINGS_INDEX.map((e) => ({ name: e.name, aliases: e.words, render: (row) => {
                // A click on a search result marks this hidden row, so mark the real one.
                const watch = new MutationObserver(() => { if (row.settingEl.hasClass("is-flashing")) this.goTo(e); });
                watch.observe(row.settingEl, { attributeFilter: ["class"] });
                return () => watch.disconnect();
            } })) },
        ];
    }
    private goTo(e: IndexEntry): void {
        if (!this.preview) return;
        const [tab, part] = e.tab.split(":"), row = e.row ?? e.name;
        this.open = tab as Tab;
        this.themeOpen = part ?? "cards";
        if (row === "Folder in the vault") { this.search = ""; this.group = MINE; this.filter(); this.drawThumbs(this.shown()); }
        this.refresh();
        this.showTab();
        const pane = this.panes[tab], names = [this.topBox, pane].flatMap((box) => [...box.querySelectorAll<HTMLElement>(".vaultscape-row-name, .setting-item-name, .vaultscape-title > span, .vaultscape-feel-name, summary")]);
        const find = (text?: string) => names.find((n) => n.textContent === text && n.isShown());
        const name = find(row) ?? find(e.near), box = name?.closest<HTMLElement>(".vaultscape-row, .setting-item, .vaultscape-title, .vaultscape-feel, summary") ?? pane.querySelector<HTMLElement>(".vaultscape-find");
        box?.scrollIntoView({ block: "center" });
        box?.addClass("vaultscape-found");
        window.setTimeout(() => box?.removeClass("vaultscape-found"), 1800);
    }

    /* A live picture, two controls for everything, then six tabs. */
    private draw(el: HTMLElement): void {
        this.closePreview();
        const bg = this.plugin.background;
        el.empty();
        el.addClass("vaultscape-tab");

        const box = el.createDiv({ cls: "vaultscape-preview" });
        const canvas = box.createEl("canvas");
        const r = bg.root?.getBoundingClientRect() ?? { width: 16, height: 9 };
        box.setCssStyles({ aspectRatio: String(Math.min(2.4, Math.max(1.5, r.width / Math.max(r.height, 1)))) });
        const text = box.createDiv({ cls: "vaultscape-preview-text" });
        text.createDiv({ text: "Text on this background" });
        text.createDiv({ text: "This is how a note looks. Fade behind text makes it easier to read." });
        this.hint = box.createDiv({ cls: "vaultscape-preview-hint" });
        this.buildMock(box);
        this.preview = new Preview(this.plugin, canvas);
        this.dragOn(canvas);
        bg.onMedia = () => { if (this.preview) this.preview.dirty = true; this.onMedia(); };

        this.welcome = this.isNew ? el.createDiv({ cls: "vaultscape-note vaultscape-welcome", text: "Click a picture below. That is all you need. The rest is optional." }) : null;
        this.topBox = el.createDiv({ cls: "vaultscape-topbox" });

        const nav = el.createDiv({ cls: "vaultscape-tabs", attr: { role: "tablist" } });
        this.tabs = {};
        for (const [id, name] of Object.entries(TABS)) {
            const b = nav.createEl("button", { cls: "vaultscape-tab-button", text: name, attr: { role: "tab" } });
            b.addEventListener("click", () => { this.open = id as Tab; this.showTab(); });
            this.tabs[id] = b;
        }
        this.panes = {};
        for (const id of Object.keys(TABS)) this.panes[id] = el.createDiv({ cls: "vaultscape-pane" });

        // Open with the group of the current style, so the sliders are near.
        if (!this.group && this.isNew) this.group = START;
        if (!this.group) this.group = Object.keys(STYLE_GROUPS).find((g) => STYLE_GROUPS[g].includes(this.s.bgStyle)) ?? (isOwn(this.s.bgStyle) ? MINE : ALL);

        const pane = this.panes.style, find = pane.createDiv({ cls: "vaultscape-find" });
        const input = find.createEl("input", { cls: "vaultscape-search", type: "search", attr: { placeholder: `Search ${Object.keys(STYLES).length} styles`, "aria-label": "Search the styles" } });
        input.value = this.search;
        this.chip(find, "Random style", () => this.random(), "shuffle").title = "Another style from the group below.";
        const chips = pane.createDiv({ cls: "vaultscape-chips vaultscape-groups" });
        this.mineBox = pane.createDiv({ cls: "vaultscape-mine" });
        this.grid = pane.createDiv({ cls: "vaultscape-style-grid" });
        this.emptyNote = pane.createDiv({ cls: "vaultscape-note vaultscape-empty" });
        this.cards = {};
        this.watcher = new (this.containerEl.win as Window & { IntersectionObserver: typeof IntersectionObserver }).IntersectionObserver((list) => {
            for (const e of list) {
                const st = (e.target as HTMLElement).dataset.style ?? "";
                if (e.isIntersecting) this.inView.add(st); else this.inView.delete(st);
            }
            this.nextThumbs(80);
        }, { rootMargin: "60px" });
        for (const n of ["wheel", "pointerdown", "keydown"] as const) el.addEventListener(n, () => { this.busyAt = performance.now(); }, { passive: true });
        const buttons: Record<string, HTMLElement> = {};
        this.filter = () => {
            const q = this.search.trim(), shown = this.shown(), set = new Set(shown);
            this.mineBox.toggle(!q && this.group === MINE);
            for (const [g, b] of Object.entries(buttons)) b.toggleClass("is-active", !q && g === this.group);
            for (const [st, c] of Object.entries(this.cards)) c.toggle(set.has(st));
            this.emptyNote.setText(shown.length ? "" : q ? `No style matches "${q}".` : this.group === FAVS ? "No favourites yet. Click the star on a picture." : "");
        };
        const show = () => { this.filter(); this.drawThumbs(this.shown()); };
        for (const g of [START, FAVS, ALL, ...Object.keys(STYLE_GROUPS), MINE]) {
            buttons[g] = this.chip(chips, g, () => { this.search = input.value = ""; this.group = g; show(); this.grid.scrollTop = 0; });
        }
        input.addEventListener("input", () => { this.search = input.value; show(); });

        for (const st of Object.values(STYLE_GROUPS).flat()) this.card(st, STYLES[st]).title = STYLE_ABOUT[st];
        this.mine();
        this.filter();
        this.ctl = pane.createDiv({ cls: "vaultscape-controls" });
        this.controls();
        this.drawThumbs(this.shown());
    }

    private showTab(): void {
        for (const [id, b] of Object.entries(this.tabs)) {
            b.toggleClass("is-active", id === this.open);
            b.setAttribute("aria-selected", String(id === this.open));
            this.panes[id].toggle(id === this.open);
        }
        // The strength of the background is not a part of the theme.
        this.topBox.toggle(this.open !== "theme");
        this.welcome?.toggle(this.open === "style");
        this.syncMock();
    }

    private card(st: string, name: string): HTMLElement {
        const card = this.grid.createEl("button", { cls: "vaultscape-style-card" });
        card.dataset.style = st;
        this.watcher?.observe(card);
        card.createEl("img", { attr: { alt: "", width: 160, height: 100 } });
        const star = card.createSpan({ cls: "vaultscape-star", attr: { role: "button", "aria-label": `Favourite: ${name}`, title: "Favourite" } });
        setIcon(star, "star");
        star.toggleClass("is-fav", this.s.bgFavorites.includes(st));
        star.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            const fav = this.plugin.toggleFavorite(st);
            star.toggleClass("is-fav", fav);
            this.filter();
            this.sync.forEach((f) => f());
        });
        card.createDiv({ text: name });
        card.addEventListener("click", () => this.pick(st));
        this.cards[st] = card;
        return card;
    }

    /* The screen pixels of the note area. */
    private pageSize(): [number, number] {
        const r = this.plugin.background.root?.getBoundingClientRect(), win = this.containerEl.win, k = win.devicePixelRatio || 1;
        return [Math.round((r?.width || win.innerWidth) * k), Math.round((r?.height || win.innerHeight) * k)];
    }

    /* Your own pictures and videos: the folder, a button to add files, advice
     * about the size, and one card for each file. */
    private mine(): void {
        const s = this.s, box = this.mineBox;
        box.empty();
        this.files = {};
        for (const [st, c] of Object.entries(this.cards)) if (isOwn(st)) { c.remove(); delete this.cards[st]; }
        const reload = (path: string) => {
            if (path === s.bgFolder) return;
            s.bgFolder = path;
            this.plugin.saveSoon();
            this.mine();
            this.filter();
            this.drawThumbs(this.shown());
        };
        const bar = new Setting(box).setName("Folder in the vault").setClass("vaultscape-folder");
        bar.addText((t) => {
            t.setPlaceholder("Backgrounds").setValue(s.bgFolder);
            t.inputEl.addEventListener("change", () => reload(t.getValue().trim()));
            new FolderSuggest(this.app, t.inputEl, reload);
        });
        const input = bar.controlEl.createEl("input", { cls: "vaultscape-file", type: "file", attr: { accept: ACCEPT, multiple: "" } });
        input.addEventListener("change", () => { void this.add([...input.files ?? []]); });
        this.chip(bar.controlEl, "Add pictures or videos", () => { input.value = ""; input.click(); });
        this.iconButton(bar.controlEl, "vaultscape-again", "refresh-cw", "Read the folder again", () => { this.mine(); this.filter(); this.drawThumbs(this.shown()); });

        const files = listMedia(this.app, s.bgFolder), [w, h] = this.pageSize();
        for (const f of files) {
            const st = ownStyle(f.path);
            this.files[st] = f;
            const card = this.card(st, f.basename);
            const bin = card.createSpan({ cls: "vaultscape-star vaultscape-bin", attr: { role: "button", "aria-label": `Delete ${f.name}`, title: "Delete this file" } });
            setIcon(bin, "trash-2");
            bin.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); this.askDelete(st); });
            if (isVideo(f.path)) setIcon(card.createDiv({ cls: "vaultscape-film", attr: { "aria-label": "Video" } }), "play");
        }
        for (const [st, c] of Object.entries(this.cards)) c.toggleClass("is-active", st === s.bgStyle);
        box.createDiv({ cls: "vaultscape-note", text: (files.length ? "" : "No pictures here yet. ")
            + `Best size for this window: ${w} x ${h} pixels or more. JPG, PNG, WebP, AVIF, GIF, MP4 and WebM work. A video of 10 to 30 seconds, without sound and below 50 MB, is light. Added files are copied into the folder, so they sync with the vault.` });
    }
    private askDelete(st: string): void {
        const file = this.files[st];
        if (!file) return;
        new DeleteModal(this.app, file, () => { void this.deleteOwn(file); }).open();
    }
    private async deleteOwn(file: TFile): Promise<void> {
        try {
            // The plugin then forgets the style.
            if (await this.app.fileManager.trashFile(file) === false) return;
        } catch (e) {
            new Notice(`Vaultscape: the file was not deleted. ${e instanceof Error ? e.message : ""}`);
            return;
        }
        if (!this.preview) return;
        this.preview.setStyle();
        this.mine();
        this.controls();
        this.filter();
        this.drawThumbs(this.shown());
        new Notice(`Vaultscape: "${file.name}" is in the bin.`);
    }
    private async add(files: File[]): Promise<void> {
        if (!files.length) return;
        const s = this.s;
        if (!s.bgFolder.trim()) s.bgFolder = DEFAULTS.bgFolder;
        try {
            const paths = await addMedia(this.app, s.bgFolder, files);
            if (paths.length < files.length) new Notice("Vaultscape: some files are not a picture or a video that works here.");
            this.mine();
            this.filter();
            if (paths.length) this.pick(ownStyle(paths[0]));
            this.drawThumbs(this.shown());
        } catch (e) {
            new Notice(`Vaultscape: the file was not added. ${e instanceof Error ? e.message : ""}`);
        }
    }

    private chip(parent: HTMLElement, text: string, fn: () => void, icon = ""): HTMLElement {
        const b = parent.createEl("button", { cls: "vaultscape-chip" });
        if (icon) { setIcon(b, icon); b.addClass("has-icon"); }
        b.appendText(text);
        b.addEventListener("click", fn);
        return b;
    }
    private iconButton(parent: HTMLElement, cls: string, icon: string, label: string, fn: () => void): HTMLElement {
        const b = parent.createEl("button", { cls: [cls, "clickable-icon"], attr: { "aria-label": label } });
        setIcon(b, icon);
        b.addEventListener("click", fn);
        return b;
    }
    /* A heading with room for buttons at its right side. */
    private heading(text: string, cls = ""): HTMLElement {
        const h = new Setting(this.ctl).setName(text).setHeading().setClass("vaultscape-head");
        if (cls) h.setClass(cls);
        return h.controlEl;
    }

    private pick(st: string): void {
        const p = this.plugin, bg = p.background, old = this.s.bgStyle;
        if (st === old) return;
        bg.overrideStyle = null;
        bg.overrideOff = false;
        switchStyle(this.s, st);
        void p.saveSettings();
        p.updateStatusBar();
        if (!this.preview) { bg.start(true); return; }   // the settings are closed
        // First the live picture. The notes follow when the style is ready.
        if (this.preview.gl) { bg.hold = true; this.preview.setStyle(() => bg.start(true)); } else bg.start(true);
        this.controls();
        this.drawThumbs([old, ...this.shown()]);
    }

    /* Another style, by chance. Your own sliders of each style stay as they are. */
    random(): void {
        const open = this.preview ? this.shown() : Object.values(STYLE_GROUPS).flat(), list = open.filter((st) => st !== this.s.bgStyle);
        if (list.length) this.pick(list[Math.floor(Math.random() * list.length)]);
    }

    private shown(): string[] {
        const all = Object.keys(this.cards);
        const q = this.search.trim().toLowerCase();
        if (q) {
            return all.filter((st) => {
                if (isOwn(st)) return pathOf(st).toLowerCase().includes(q) || "my pictures".includes(q);
                const g = Object.keys(STYLE_GROUPS).find((k) => STYLE_GROUPS[k].includes(st)) ?? "";
                const hay = `${STYLES[st] ?? ""} ${st} ${g} ${STYLE_ABOUT[st] ?? ""}`.toLowerCase();
                return hay.includes(q);
            });
        }
        if (this.group === ALL) return all;
        if (this.group === START) return START_STYLES;
        if (this.group === FAVS) return all.filter((st) => this.s.bgFavorites.includes(st));
        if (this.group === MINE) return all.filter(isOwn);
        return STYLE_GROUPS[this.group] ?? all;
    }

    /* The small pictures. A new one costs the graphics card some work, so only the
     * cards that you see get one, and only while you do not scroll or click. The
     * graphics card prepares three at the same time, and one is drawn per step. Until then a card keeps its old picture. */
    private drawThumbs(list: string[]): void {
        this.thumbs ??= (this.app.loadLocalStorage(THUMB_STORE) as Record<string, Thumb> | null) ?? {};
        for (const st of list) if (!isOwn(st)) this.showThumb(st);
        this.thumbList = list.filter((st) => !isOwn(st));
        void this.drawOwnThumbs(list.filter(isOwn));
        this.nextThumbs(250);
    }
    private showThumb(st: string): void {
        const url = this.thumbs?.[st]?.url, img = this.cards[st]?.querySelector("img");
        if (url && img && img.getAttribute("src") !== url) img.setAttribute("src", url);
    }
    private thumbKey(st: string): string {
        const s = this.s, bg = this.plugin.background;
        return JSON.stringify([THUMB_VERSION, valuesOf(s, st), s.bgParams[st], bg.base, bg.accent, s.bgDither, s.bgDitherMode, s.bgHarmony, s.bgTint2, s.bgZoom]);
    }
    private stopThumbs(): void {
        window.clearTimeout(this.thumbTimer);
        window.cancelAnimationFrame(this.thumbFrame);
        this.thumbTimer = this.thumbFrame = 0;
        this.thumbJobs.clear();
        this.plugin.background.thumbDone();
        if (this.thumbsChanged) this.app.saveLocalStorage(THUMB_STORE, this.thumbs);
        this.thumbsChanged = false;
    }
    private nextThumbs(wait: number): void {
        if (!this.preview || this.thumbFrame) return;
        window.clearTimeout(this.thumbTimer);
        this.thumbTimer = window.setTimeout(() => {
            this.thumbTimer = 0;
            const bg = this.plugin.background, cache = this.thumbs;
            // The live picture and your own work go first.
            if (this.preview?.job || performance.now() - this.busyAt < 350) { this.nextThumbs(200); return; }
            if (!cache) return;
            if (!bg.base) bg.readColours();
            const next = this.thumbList.filter((x) => this.inView.has(x) && cache[x]?.key !== this.thumbKey(x)).slice(0, 3);
            if (!next.length) { this.stopThumbs(); return; }
            for (const x of next) if (!this.thumbJobs.has(x)) this.thumbJobs.set(x, bg.thumbStart(x, THUMB_W, THUMB_H));
            const look = () => {
                this.thumbFrame = 0;
                const st = next.find((x) => { const j = this.thumbJobs.get(x); return !j || !bg.thumbGl || bg.ready(bg.thumbGl.gl, j); });
                if (st === undefined) { this.thumbFrame = window.requestAnimationFrame(look); return; }
                const job = this.thumbJobs.get(st);
                this.thumbJobs.delete(st);
                cache[st] = { key: this.thumbKey(st), url: (job && bg.thumb(st, THUMB_W, THUMB_H, job)) || (cache[st]?.url ?? "") };
                this.thumbsChanged = true;
                this.showThumb(st);
                this.nextThumbs(30);
            };
            this.thumbFrame = window.requestAnimationFrame(look);
        }, wait);
    }

    /* The small pictures of your own files, one after the other. */
    private async drawOwnThumbs(list: string[]): Promise<void> {
        const run = ++this.thumbRun, cache = this.thumbs;
        if (!cache) return;
        let fresh = false;
        for (const st of Object.keys(cache)) if (isOwn(st) && !this.files[st]) { delete cache[st]; fresh = true; }
        for (const st of list) {
            const file = this.files[st];
            if (!file) continue;
            const key = `${file.stat.mtime} ${file.stat.size}`;
            if (cache[st]?.key !== key) {
                const url = await mediaThumb(this.app, file, THUMB_W, THUMB_H, `rgb(${(this.plugin.background.base ?? [0, 0, 0]).map((c) => Math.round(c * 255)).join(",")})`);
                if (run !== this.thumbRun) return;
                cache[st] = { key, url };
                fresh = true;
            }
            if (cache[st].url) this.cards[st]?.querySelector("img")?.setAttribute("src", cache[st].url);
        }
        if (fresh) this.app.saveLocalStorage(THUMB_STORE, cache);
    }

    /* Drag an object in the live picture to move it. */
    private dragOn(canvas: HTMLCanvasElement): void {
        let on = false, from = [0, 0, 0, 0];
        const move = (e: PointerEvent) => {
            const r = canvas.getBoundingClientRect(), at = isOwn(this.s.bgStyle) ? this.preview?.place() : null;
            if (at) {
                const k = canvas.width / r.width, d = [(e.clientX - from[0]) * k, (e.clientY - from[1]) * k];
                [at.slackX, at.slackY].forEach((slack, i) => {
                    if (Math.abs(slack) > 2) setParam(this.s, this.s.bgStyle, i, Math.round(Math.min(100, Math.max(0, from[i + 2] + d[i] / slack * 100))));
                });
                this.refresh();
                return;
            }
            [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]
                .forEach((v, i) => setParam(this.s, this.s.bgStyle, i, Math.round(Math.min(1, Math.max(0, v)) * 100)));
            this.refresh();
        };
        canvas.addEventListener("pointerdown", (e) => {
            const st = this.s.bgStyle;
            if (!POS_STYLES.includes(st) && !isOwn(st)) return;
            canvas.setPointerCapture(e.pointerId);
            on = true;
            from = [e.clientX, e.clientY, paramOf(this.s, st, 0), paramOf(this.s, st, 1)];
            move(e);
        });
        canvas.addEventListener("pointermove", (e) => { if (on) move(e); });
        for (const n of ["pointerup", "pointercancel"] as const) canvas.addEventListener(n, () => { on = false; });
    }

    /* A slider row: name, slider, a number that you can type, and a reset
     * button that shows only when the value is not the default. */
    private row(parent: HTMLElement, o: Row): HTMLElement {
        const row = parent.createDiv({ cls: "vaultscape-row" }), id = `vaultscape-${++this.rowId}`;
        row.createEl("label", { cls: "vaultscape-row-name", text: o.name, attr: { for: id, title: o.name } });
        const range = { min: o.min, max: o.max, step: o.step };
        const slider = row.createEl("input", { cls: "slider", type: "range", attr: { id, ...range } });
        const num = row.createEl("input", { cls: "vaultscape-num", type: "number", attr: { ...range, "aria-label": `${o.name}, number` } });
        const set = (v: number) => {
            if (Number.isFinite(v)) { o.set(Math.min(o.max, Math.max(o.min, v))); this.refresh(); } else sync();
        };
        const back = this.iconButton(row, "vaultscape-reset", "rotate-ccw", `Back to ${o.def}`, () => set(o.def));
        const sync = () => {
            const v = o.get();
            slider.value = num.value = String(v);
            slider.setCssProps({ "--slider-fill-ratio": String((v - o.min) / (o.max - o.min)) });
            back.toggleClass("is-off", v === o.def);
        };
        slider.addEventListener("input", () => set(Number(slider.value)));
        num.addEventListener("change", () => set(num.value === "" ? NaN : Number(num.value)));
        if (o.desc) row.createDiv({ cls: "vaultscape-row-desc", text: o.desc });
        this.sync.push(sync);
        return row;
    }
    private valueRow(parent: HTMLElement, name: string, desc: string, key: NumberKey, min: number, max: number, step: number): HTMLElement {
        const def = { ...DEFAULTS, ...styleDefaults(this.s.bgStyle) }[key];
        return this.row(parent, { name, desc, min, max, step, def, get: () => this.s[key], set: (v) => { this.s[key] = v; } });
    }
    private paramRow(parent: HTMLElement, st: string, i: number, isPos: boolean): void {
        const [name, desc, min, max, step, def] = rowsOf(st)[i];
        if (name) this.row(parent, { name, desc: isPos && i < 2 ? "" : desc, min, max, step, def, get: () => paramOf(this.s, st, i), set: (v) => setParam(this.s, st, i, v) });
    }
    private toggleRow(parent: HTMLElement, name: string, desc: string, key: ToggleKey, after?: () => void): void {
        new Setting(parent).setName(name).setDesc(desc)
            .addToggle((t) => t.setValue(this.s[key]).onChange((v) => { this.s[key] = v; this.changed(); after?.(); }));
    }

    /* Your own looks: everything that belongs to the style, so its sliders,
     * brightness and colour. */
    private lookOf(st: string): Omit<OwnLook, "name"> {
        const s = this.s, k: Record<string, unknown> = {};
        const keys: readonly (keyof VaultscapeSettings)[] = [...STYLE_KEYS, ...(st === "topo" ? TOPO_KEYS : []), ...(st === "fluted" ? ["bgRibW" as const] : [])];
        for (const key of keys) k[key] = s[key];
        return { p: rowsOf(st).map((_, i) => paramOf(s, st, i)), k };
    }
    private ownLooks(line: HTMLElement, st: string): void {
        const s = this.s, list = s.bgLooks[st] ?? [];
        const same = (o: OwnLook) => { const v = this.lookOf(st); return JSON.stringify([v.p, v.k]) === JSON.stringify([o.p, o.k]); };
        for (const o of list) {
            const b = this.chip(line, o.name, () => {
                o.p.forEach((v, i) => setParam(s, st, i, v));
                Object.assign(s, o.k);
                this.refresh();
            });
            b.addClass("vaultscape-own");
            this.sync.push(() => b.toggleClass("is-active", same(o)));
            this.iconButton(line, "vaultscape-x", "x", `Delete ${o.name}`, () => {
                s.bgLooks[st] = list.filter((q) => q !== o);
                this.changed();
                this.controls();
            });
        }
        const add = this.chip(line, "+ Save this look", () => {
            add.hide();
            const box = line.createEl("input", { cls: "vaultscape-look-name", type: "text", attr: { placeholder: "Name, then Enter", maxlength: 24, "aria-label": "Name of the look" } });
            box.focus();
            box.addEventListener("keydown", (e) => {
                if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); this.controls(); return; }
                const name = box.value.trim();
                if (e.key !== "Enter" || e.isComposing || !name) return;
                s.bgLooks[st] = [...list.filter((q) => q.name !== name), { name, ...this.lookOf(st) }];
                this.changed();
                this.controls();
            });
        });
        add.addClass("vaultscape-add");
    }

    private controls(): void {
        const s = this.s, st = s.bgStyle, isPos = POS_STYLES.includes(st) || isOwn(st);
        this.sync = [];
        this.onMedia = () => {};
        for (const [id, p] of Object.entries(this.panes)) if (id !== "style") p.empty();
        this.ctl.empty();
        this.topControls();
        for (const [k, c] of Object.entries(this.cards)) {
            c.toggleClass("is-active", k === st);
            c.setAttribute("aria-pressed", String(k === st));
            c.querySelector(".vaultscape-star")?.toggleClass("is-fav", s.bgFavorites.includes(k));
        }
        this.hint.setText(isPos ? "Drag to move it" : "");
        this.preview?.canvas.toggleClass("can-drag", isPos);
        this.styleControls(st, isPos);
        this.powerControls(this.panes.power);
        this.readingControls(this.panes.reading);
        this.effectControls(this.panes.effects, st);
        this.autoControls(this.panes.auto);
        this.themeControls(this.panes.theme);
        this.sync.push(() => this.syncMock());
        this.showTab();
        this.sync.forEach((f) => f());
    }

    /* Two columns with rows. On a narrow page they stand below each other. */
    private columns(parent: HTMLElement): [HTMLElement, HTMLElement] {
        const cols = parent.createDiv({ cls: "vaultscape-cols" });
        return [cols.createDiv({ cls: "vaultscape-rows" }), cols.createDiv({ cls: "vaultscape-rows" })];
    }
    private title(parent: HTMLElement, text: string): HTMLElement {
        const h = parent.createDiv({ cls: "vaultscape-title" });
        h.createSpan({ text });
        return h;
    }
    private choice(parent: HTMLElement, name: string, desc: string, options: Record<string, string>, get: () => string, set: (v: string) => void): HTMLElement {
        const row = new Setting(parent).setName(name).setDesc(desc).addDropdown((d) => {
            d.addOptions(options).setValue(get()).onChange((v) => { set(v); this.changed(); });
            this.sync.push(() => { d.setValue(get()); });
        });
        return row.settingEl;
    }
    /* A list that shows the colours of each choice. */
    private colourChoice(parent: HTMLElement, name: string, desc: string, options: Record<string, { label: string; dots: string[] }>, get: () => string, set: (v: string) => void): HTMLElement {
        const row = new Setting(parent).setName(name).setDesc(desc);
        const dotsOn = (el: HTMLElement | DocumentFragment, dots: string[]) => {
            const box = el.createSpan({ cls: "vaultscape-dots is-small" });
            for (const hex of dots) box.createSpan().setCssProps({ "--vaultscape-dot": hex });
        };
        const b = row.controlEl.createEl("button", { cls: "dropdown vaultscape-list", attr: { "aria-haspopup": "menu" } });
        this.sync.push(() => {
            const now = options[get()];
            b.empty();
            dotsOn(b, now?.dots ?? []);
            b.createSpan({ text: now?.label ?? "Your own" });
        });
        b.addEventListener("click", () => {
            const menu = new Menu(), r = b.getBoundingClientRect();
            for (const [id, o] of Object.entries(options)) {
                menu.addItem((i) => i.setTitle(createFragment((f) => { dotsOn(f, o.dots); f.createSpan({ text: o.label }); })).setChecked(id === get()).onClick(() => { set(id); this.refresh(); }));
            }
            menu.showAtPosition({ x: r.left, y: r.bottom + 2, width: r.width }, b.doc);
        });
        return row.settingEl;
    }
    private picker(parent: HTMLElement, options: Record<string, string>, value: string, set: (v: string) => void): void {
        const sel = parent.createEl("select", { cls: "dropdown" });
        for (const [id, name] of Object.entries(options)) sel.createEl("option", { text: name }).value = id;
        sel.value = value;
        sel.addEventListener("change", () => { set(sel.value); this.plugin.saveSoon(); this.plugin.applyNoteRules(); });
    }
    /* A part that you can fold. */
    private fold(parent: HTMLElement, key: string, title: string): HTMLElement {
        const box = parent.createEl("details", { cls: "vaultscape-box" });
        box.open = this.opened.has(key);
        box.createEl("summary", { text: title });
        box.addEventListener("toggle", () => { if (box.open) this.opened.add(key); else this.opened.delete(key); });
        return box.createDiv({ cls: "vaultscape-box-body" });
    }

    /* Above the tabs: on or off, how strong, and one click for the whole feel. */
    private topControls(): void {
        const el = this.topBox;
        el.empty();
        const [left, right] = this.columns(el);
        this.toggleRow(left, "Show the background", "", "bgEnabled");
        this.valueRow(right, "Visibility", "", "bgVis", 0, 200, 1);
        const line = el.createDiv({ cls: "vaultscape-feel" });
        line.createSpan({ cls: "vaultscape-feel-name", text: "Overall feel" });
        for (const f of FEEL_PRESETS) {
            const b = this.chip(line, f.name, () => {
                this.plugin.applyFeel(f);
                this.refresh();
            });
            b.title = f.desc;
            this.sync.push(() => b.toggleClass("is-active", this.plugin.hasFeel(f)));
        }
        const about = el.createDiv({ cls: "vaultscape-note vaultscape-feel-about" });
        this.sync.push(() => about.setText(FEEL_PRESETS.find((f) => this.plugin.hasFeel(f))?.desc ?? "Your own mix of the values below."));
    }

    /* The controls of this style only. */
    private styleControls(st: string, isPos: boolean): void {
        const s = this.s, rows = rowsOf(st), own = isOwn(st);
        const head = this.heading(own ? pathOf(st).split("/").pop() ?? "" : STYLES[st]);
        const fav = this.chip(head, "Favourite", () => {
            this.plugin.toggleFavorite(st);
            this.filter();
            this.controls();
        }, "star");
        fav.toggleClass("is-active", s.bgFavorites.includes(st));
        if (rows.length && !own) this.chip(head, "Shuffle", () => {
            rows.forEach(([name, , min, max, step], i) => {
                if (!name || (isPos && i < 2)) return;
                const lo = min + 0.12 * (max - min), hi = max - 0.22 * (max - min);
                setParam(s, st, i, Number((Math.round((lo + Math.random() * (hi - lo)) / step) * step).toFixed(2)));
            });
            this.refresh();
        });
        this.chip(head, "Reset", () => {
            delete s.bgParams[st];
            Object.assign(s, styleDefaults(st));
            if (st === "topo") for (const k of TOPO_KEYS) s[k] = DEFAULTS[k];
            if (st === "fluted") s.bgRibW = DEFAULTS.bgRibW;
            this.refresh();
        });

        if (own && this.files[st]) this.chip(head, "Delete", () => this.askDelete(st), "trash-2").title = "Removes this file from your vault.";

        if (!own) this.ctl.createDiv({ cls: "vaultscape-note vaultscape-about", text: STYLE_ABOUT[st] });
        const line = this.ctl.createDiv({ cls: "vaultscape-chips vaultscape-looks" });
        for (const [name, look] of Object.entries(LOOKS[kindOf(st)] ?? {})) {
            const p = look.p ?? [], flat = Object.entries(look.flat ?? {});
            const b = this.chip(line, name, () => {
                p.forEach((v, i) => { if (v !== null) setParam(s, st, i, v); });
                Object.assign(s, look.flat);
                if (look.tint !== undefined) s.bgTint = look.tint;
                this.refresh();
            });
            this.sync.push(() => b.toggleClass("is-active", p.every((v, i) => v === null || paramOf(s, st, i) === v)
                && flat.every(([k, v]) => s[k as NumberKey] === v) && (look.tint === undefined || s.bgTint === look.tint)));
        }
        this.ownLooks(line, st);

        const [shape, light] = this.columns(this.ctl);
        if (own) this.ownTools(shape, st);
        rows.forEach((_, i) => { if (!own || i !== OWN.speed || isVideo(st) || st.toLowerCase().endsWith(".gif")) this.paramRow(shape, st, i, isPos); });
        if (st === "topo") {
            this.valueRow(shape, "Line count", "Fewer gives wider spacing.", "topoLevels", 15, 150, 1);
            this.valueRow(shape, "Detail", "Small bends and rings.", "topoDetail", 0, 100, 1);
            this.valueRow(shape, "Twist", "How much the ridges bend.", "topoWarp", 0, 100, 1);
            this.valueRow(shape, "3D depth", "Strength of light and shadow.", "topoRelief", 0, 100, 1);
            this.valueRow(shape, "Light direction", "Degrees. 0 is the top, 270 the left.", "topoLight", 0, 359, 1);
            this.valueRow(shape, "Line brightness", "0 hides the lines.", "topoLines", 0, 100, 1);
        }
        if (st === "fluted") this.valueRow(shape, "Rib width", "Screen pixels per rib.", "bgRibW", 8, 120, 2);
        if (hasZoom(st)) this.valueRow(shape, "Zoom", "The same for all styles that have this slider.", "bgZoom", 40, 250, 5);

        this.colours(light);
        this.valueRow(light, own ? "Strength" : "Brightness", own ? "0 is the plain page, 100 the full picture." : "How bright the picture is. 0 is a plain page.", "bgBright", 0, 100, 1);
        this.valueRow(light, own ? "One colour" : "Colour strength", own ? "Turns the picture into the colour above." : "How strong the colour above is. 0 is grey.", "bgGreen", 0, 100, 1);
        if (!own) this.valueRow(light, "Amount of colour", STYLE_TEXT[st] ?? "How much gets the colour. The rest is grey.", "bgPeak", 5, 95, 1);
        this.shareControls(this.fold(this.ctl, "share", "Save as wallpaper, or share this look"));
    }

    /* For your own picture: its size and the advice, how it fills the page, mirror. */
    private ownTools(parent: HTMLElement, st: string): void {
        const note = parent.createDiv({ cls: "vaultscape-note" });
        const show = () => {
            const m = this.plugin.background.media(st), [w, h] = this.pageSize();
            if (!m || m.error || !m.w) { note.setText(m?.error ?? "Opens the file..."); return; }
            const cut = Math.round(100 - 100 * Math.min(m.w * h / (m.h * w), m.h * w / (m.w * h)));
            note.setText(`${m.w} x ${m.h} pixels. ` + (Math.max(w / m.w, h / m.h) > 1.3 ? `Small for this page (${w} x ${h}): some Blur hides that. ` : "Large enough for this page. ")
                + (cut > 12 ? `Fill cuts off ${cut}% of it.` : ""));
        };
        this.onMedia = show;
        show();
        new Setting(parent).setName("On the page").setDesc("How the picture fits the page.").addDropdown((d) => {
            d.addOptions(FITS).onChange((v) => { setParam(this.s, st, OWN.fit, Number(v)); this.refresh(); });
            this.sync.push(() => { d.setValue(String(paramOf(this.s, st, OWN.fit))); });
        });
        new Setting(parent).setName("Mirror").setDesc("Left becomes right.").addToggle((t) => {
            t.setValue(paramOf(this.s, st, OWN.mirror) === 1).onChange((v) => { setParam(this.s, st, OWN.mirror, v ? 1 : 0); this.changed(); });
            this.sync.push(() => { const v = paramOf(this.s, st, OWN.mirror) === 1; if (t.getValue() !== v) t.setValue(v); });
        });
    }

    private colours(parent: HTMLElement): void {
        const s = this.s, line = parent.createDiv({ cls: "vaultscape-swatches" });
        const setTint = (v: string) => { s.bgTint = v; this.refresh(); };
        const theme = this.chip(line, "Follow theme", () => setTint(""));
        theme.addClass("vaultscape-theme");
        theme.title = "Uses the accent colour of your theme, and changes with it.";
        this.sync.push(() => theme.toggleClass("is-active", !s.bgTint));
        for (const [name, hex] of Object.entries(TINTS)) {
            const b = line.createEl("button", { cls: "vaultscape-swatch", attr: { "aria-label": name, title: name } });
            b.setCssProps({ "--vaultscape-swatch": hex });
            b.addEventListener("click", () => setTint(hex));
            this.sync.push(() => b.toggleClass("is-active", s.bgTint === hex));
        }
        const own = line.createEl("label", { cls: "vaultscape-own-colour", attr: { title: "Your own colour" } });
        const free = own.createEl("input", { type: "color", cls: "vaultscape-swatch-free", attr: { "aria-label": "Your own colour" } });
        free.addEventListener("input", () => setTint(free.value));
        this.sync.push(() => {
            free.value = s.bgTint || "#" + this.plugin.background.accent.map((c) => Math.round(c * 255).toString(16).padStart(2, "0")).join("");
            own.toggleClass("is-active", !!s.bgTint && !Object.values(TINTS).includes(s.bgTint));
        });
    }

    private powerControls(el: HTMLElement): void {
        const s = this.s, bg = this.plugin.background, [left, right] = this.columns(el);
        this.choice(left, "Power saving", "Softer, and less smooth.", { off: "Off", battery: "On battery", on: "Always" }, () => s.bgPower, (v) => { s.bgPower = v; });
        this.valueRow(left, "Smoothness", "Pictures per second. Lower uses less power.", "bgFps", 5, 60, 1);
        this.valueRow(left, "Speed", "100 is normal, 0 stands still.", "bgSpeedAll", 0, 300, 5);
        const minutes: Record<string, string> = { 0: "Never", 1: "After 1 minute" };
        for (let m = 2; m <= MAX_IDLE; m++) minutes[m] = `After ${m} minutes`;
        this.choice(right, "Pause when you are away", "Until you use Obsidian again.", minutes, () => String(s.bgIdle), (v) => { s.bgIdle = Number(v); });
        this.toggleRow(right, "Move behind other windows", "Off: it stops while you use another program.", "bgAlways");
        this.toggleRow(right, "Move on the phone", "Off: a still picture, which saves battery.", "bgPhoneMotion");
        const note = el.createDiv({ cls: "vaultscape-note" });
        const show = () => { const x = bg.powerText(); if (note.textContent !== x) note.setText(x); };
        show();
        if (this.preview) this.preview.onTick = () => { show(); this.plugin.watchDocument(this.containerEl.doc); };
    }

    private readingControls(el: HTMLElement): void {
        const [left, right] = this.columns(el);
        this.title(left, "Behind the text");
        this.valueRow(left, "Fade behind text", "Hides the picture there.", "bgDim", 0, 100, 1);
        this.valueRow(left, "Darken behind text", "Keeps the picture, but darker.", "bgDarkText", 0, 100, 1);
        this.valueRow(left, "Width", "100 is the width of your text.", "bgTextW", 30, 250, 5);
        this.title(right, "The whole page");
        this.valueRow(right, "Darken everything", "On a light theme it gets lighter.", "bgDark", 0, 100, 1);
        this.valueRow(right, "Darken the edges", "The sides and the corners.", "bgEdge", 0, 100, 1);
        if (Platform.isMobile) return;
        this.title(right, "Side panels");
        this.valueRow(right, "Picture in the panels", "0 keeps the panels plain.", "bgSide", 0, 100, 1);
        this.valueRow(right, "Darken the panels", "Also makes the text there darker.", "bgSideDark", 0, 100, 1);
    }

    /* What you can put on top of each style. */
    private effectControls(el: HTMLElement, st: string): void {
        const s = this.s, [left, right] = this.columns(el), always = st === "dither";
        // A row that shows only while its main control is on.
        const only = (on: () => boolean, ...rows: HTMLElement[]) => { this.sync.push(() => rows.forEach((r) => r.toggle(on()))); };
        const again = () => this.sync.forEach((f) => f());

        this.toggleRow(left, "Draw with dots", always ? "This style always has dots." : "As an old print or an old screen.", "bgDither", again);
        only(() => s.bgDither || always,
            this.choice(left, "Dot pattern", "The order of the dots.", DITHER_MODES, () => s.bgDitherMode, (v) => { s.bgDitherMode = v; }),
            this.valueRow(left, "Dot size", "How large each dot is.", "bgDot", 1, 8, 1));
        this.choice(left, "Weather and light", "On top of the style.", ATMOS_MODES, () => s.bgAtmos, (v) => { s.bgAtmos = v; again(); });
        only(() => s.bgAtmos !== "off", this.valueRow(left, "Its strength", "", "bgAtmosStrength", 10, 100, 5));
        this.choice(left, "Second style", "Mixed in. Uses more power.", { "": "None", ...STYLES }, () => s.bgBlendStyle, (v) => { s.bgBlendStyle = v; again(); });
        only(() => !!s.bgBlendStyle,
            this.choice(left, "How they mix", "", BLEND_MODES, () => s.bgBlendMode, (v) => { s.bgBlendMode = v; }),
            this.valueRow(left, "Its strength", "", "bgBlendMix", 5, 100, 5));
        this.valueRow(left, "Film grain", "Small noise, as on old film.", "bgGrain", 0, 100, 1);

        this.choice(right, "Second colour", "Mixed with your own colour.", HARMONY_MODES, () => s.bgHarmony, (v) => { s.bgHarmony = v; s.bgContrast = v !== "off"; again(); });
        const custom = new Setting(right).setName("Your second colour");
        const pick = custom.controlEl.createEl("input", { type: "color", cls: "vaultscape-swatch-free", attr: { "aria-label": "Your second colour" } });
        pick.value = s.bgTint2 || "#e6b566";
        pick.addEventListener("input", () => { s.bgTint2 = pick.value; this.changed(); });
        only(() => s.bgHarmony === "custom", custom.settingEl);
        this.choice(right, "Follow the mouse", "The picture reacts a little.", REACT_MODES, () => s.bgReact, (v) => { s.bgReact = v; again(); });
        only(() => s.bgReact !== "off", this.valueRow(right, "Its strength", "", "bgReactStrength", 10, 100, 5));
        this.toggleRow(right, "Glow when you type", "A soft light at the edges.", "bgPulse");

        this.toggleRow(right, "Real sun and moon", "The light of a place on earth. Works offline.", "bgAstroSync", again);
        const at = Object.keys(ASTRO_PRESETS).find((k) => Math.abs(ASTRO_PRESETS[k].lat - s.bgAstroLat) < 0.05 && Math.abs(ASTRO_PRESETS[k].lon - s.bgAstroLon) < 0.05) ?? "custom";
        const places: Record<string, string> = { custom: "My own place" };
        for (const [k, p] of Object.entries(ASTRO_PRESETS)) places[k] = p.label;
        const place = new Setting(right).setName("Place").addDropdown((d) => d.addOptions(places).setValue(at).onChange((v) => {
            if (!(v in ASTRO_PRESETS)) return;
            s.bgAstroLat = ASTRO_PRESETS[v].lat;
            s.bgAstroLon = ASTRO_PRESETS[v].lon;
            this.refresh();
        })).settingEl;
        const lat = this.valueRow(right, "Latitude", "North is above 0.", "bgAstroLat", -89, 89, 0.1), lon = this.valueRow(right, "Longitude", "East is above 0.", "bgAstroLon", -180, 180, 0.1);
        const tint = right.createDiv();
        this.toggleRow(tint, "Colour of the sky", "Warm at sunset, cold at night.", "bgAstroTint");
        const now = right.createDiv({ cls: "vaultscape-note" });
        this.sync.push(() => { if (s.bgAstroSync) now.setText(formatAstroSummary(this.plugin.background.astroState())); });
        only(() => s.bgAstroSync, place, lat, lon, tint, now);
    }

    private autoControls(el: HTMLElement): void {
        const s = this.s, p = this.plugin, [left, right] = this.columns(el);
        this.title(left, "Change the style");
        const from = this.choice(left, "By itself", "A new style after some time.", ROTATE_OPTIONS, () => String(s.bgRotate), (v) => { s.bgRotate = Number(v); from2.toggle(!!s.bgRotate); });
        const from2 = this.choice(left, "Choose from", "", ROTATE_POOLS, () => s.bgRotateFrom, (v) => { s.bgRotateFrom = v; });
        from.after(from2);
        from2.toggle(!!s.bgRotate);
        this.toggleRow(left, "With the time of day", "One style for each part of the day.", "bgCircadian", () => { p.applyNoteRules(); this.controls(); });
        if (s.bgCircadian) {
            const grid = left.createDiv({ cls: "vaultscape-slots" });
            for (const slot of Object.keys(CIRCADIAN_LABELS) as CircadianSlot[]) {
                grid.createSpan({ text: CIRCADIAN_LABELS[slot] });
                this.picker(grid, { off: "No background", ...STYLES }, s.bgCircadianSlots[slot], (v) => { s.bgCircadianSlots[slot] = v; });
            }
        }
        this.toggleRow(left, "Soft change", "One style fades into the next.", "bgFade");
        this.toggleRow(left, "Name in the status bar", "Click it there to choose a style.", "bgStatusBar");

        this.title(right, "Notes with their own style");
        this.toggleRow(right, "Read the note property", "In a note, write vaultscape: fjord or off.", "bgFrontmatter", () => p.applyNoteRules());
        this.rules(right);

        this.title(right, "Focus timer");
        const f = p.focus, snap = f.snapshot(), line = right.createDiv({ cls: "vaultscape-chips" });
        const after = () => { p.background.changed(); p.updateStatusBar(); this.controls(); };
        this.chip(line, snap.running ? "Pause" : snap.phase === "off" ? "Start" : "Continue", () => { f.toggle(); after(); }, snap.running ? "pause" : "play");
        if (snap.phase !== "off") this.chip(line, "Stop", () => { f.reset(); after(); });
        if (!Platform.isMobile) this.chip(line, s.bgFocusBar ? "Remove from the bar" : "Add to the bar", () => { s.bgFocusBar = !s.bgFocusBar; p.saveSoon(); after(); }, "panel-bottom").title = "The timer stands beside the icons of Obsidian.";
        this.valueRow(right, "Minutes of work", "", "bgFocusMin", 5, 90, 5);
        this.valueRow(right, "Minutes of break", "", "bgBreakMin", 1, 30, 1);
        this.choice(right, "Show the time as", "", FOCUS_STYLES, () => s.bgFocusStyle, (v) => { s.bgFocusStyle = v; });
    }

    /* A style for a folder or a tag. */
    private rules(parent: HTMLElement): void {
        const s = this.s, p = this.plugin, options = { off: "No background", ...STYLES };
        s.bgRules.forEach((rule: SceneRule, i: number) => {
            const row = parent.createDiv({ cls: "vaultscape-rule" });
            this.picker(row, { folder: "Folder", tag: "Tag" }, rule.kind, (v) => { rule.kind = v as SceneRule["kind"]; });
            const match = row.createEl("input", { type: "text", attr: { placeholder: "Name", "aria-label": "Name of the folder or the tag" } });
            match.value = rule.match;
            match.addEventListener("change", () => { rule.match = match.value.trim(); p.saveSoon(); p.applyNoteRules(); });
            this.picker(row, options, rule.style, (v) => { rule.style = v; });
            this.iconButton(row, "vaultscape-x", "x", "Remove this rule", () => { s.bgRules.splice(i, 1); p.saveSoon(); p.applyNoteRules(); this.controls(); });
        });
        const add = this.chip(parent.createDiv({ cls: "vaultscape-chips" }), "+ Style for a folder or a tag", () => {
            s.bgRules.push({ kind: "folder", match: "", style: s.bgStyle in STYLES ? s.bgStyle : "hole" });
            p.saveSoon();
            this.controls();
        });
        add.addClass("vaultscape-add");
    }

    /* The picture as a file, and the look as a text that you can send. */
    private shareControls(el: HTMLElement): void {
        const p = this.plugin, line = el.createDiv({ cls: "vaultscape-chips" });
        this.chip(line, "Picture 2560 x 1440", () => { void p.saveWallpaperPng(2560, 1440); }, "image");
        this.chip(line, "Picture 3840 x 2160", () => { void p.saveWallpaperPng(3840, 2160); }, "image");
        this.chip(line, "Video, 6 seconds", () => { void p.saveWallpaperLoop(6); }, "film");
        el.createDiv({ cls: "vaultscape-note", text: `The file goes to the folder "${this.s.bgFolder || DEFAULTS.bgFolder}" in your vault.` });
        const row = el.createDiv({ cls: "vaultscape-chips" });
        const box = row.createEl("input", { type: "text", cls: "vaultscape-code", attr: { placeholder: "Paste the text of a look here", "aria-label": "The text of a look" } });
        this.chip(row, "Use it", () => {
            if (!p.importPresetCode(box.value)) { new Notice("Vaultscape: this is not the text of a look."); return; }
            if (this.preview?.gl) this.preview.setStyle();
            this.controls();
            this.drawThumbs(this.shown());
        });
        this.chip(row, "Copy this look", () => {
            box.value = p.exportPresetCode();
            void navigator.clipboard?.writeText(box.value);
            new Notice("Vaultscape: copied. Send the text to a friend.");
        }, "copy");
    }

    /* Optional: the colours of Obsidian itself. Off leaves the theme alone. */
    private themeControls(el: HTMLElement): void {
        const t = this.s.bgTheme, doc = this.containerEl.doc, hasTheme = detectVaultscapeTheme(doc);
        const isLight = () => doc.body.classList.contains("theme-light");
        const apply = () => { this.plugin.syncThemeStudio(); this.refresh(); };
        const top = el.createDiv({ cls: "vaultscape-rows" });
        new Setting(top).setName("Change the colours of Obsidian").setDesc(t.enabled ? "These choices are stronger than the Style Settings plugin." : "Off: your theme stays as it is.")
            .addToggle((g) => g.setValue(t.enabled).onChange((v) => { t.enabled = v; apply(); this.controls(); }));

        const bar = el.createDiv({ cls: "vaultscape-seg", attr: { role: "tablist" } });
        const parts = Object.fromEntries(Object.keys(THEME_TABS).map((id) => [id, el.createDiv()]));
        const show = () => {
            bar.toggle(t.enabled);
            for (const id of Object.keys(THEME_TABS)) parts[id].toggle(t.enabled ? id === this.themeOpen : id === "cards");
        };
        for (const [id, name] of Object.entries(THEME_TABS)) {
            const b = bar.createEl("button", { text: name, attr: { role: "tab" } });
            const mark = () => { b.toggleClass("is-active", id === this.themeOpen); b.setAttribute("aria-selected", String(id === this.themeOpen)); };
            b.addEventListener("click", () => { this.themeOpen = id; this.refresh(); });
            this.sync.push(mark);
        }
        this.sync.push(show);
        this.themeCards(parts.cards, isLight);
        if (!t.enabled) return;

        type NumKey = { [K in keyof ThemeStudioConfig]: ThemeStudioConfig[K] extends number ? K : never }[keyof ThemeStudioConfig];
        type TextKey = { [K in keyof ThemeStudioConfig]: ThemeStudioConfig[K] extends string ? K : never }[keyof ThemeStudioConfig];
        const slide = (parent: HTMLElement, name: string, desc: string, key: NumKey, min: number, max: number, step = 1) =>
            this.row(parent, { name, desc, min, max, step, def: THEME_STUDIO_DEFAULTS[key], get: () => t[key], set: (v) => { t[key] = v; this.plugin.syncThemeStudio(); } });
        const choose = (parent: HTMLElement, name: string, desc: string, options: Record<string, string>, key: TextKey) =>
            this.choice(parent, name, desc, options, () => t[key], (v) => { Object.assign(t, { [key]: v }); apply(); });

        const presets = parts.reading.createDiv({ cls: "vaultscape-chips vaultscape-looks" });
        for (const [name, v] of Object.entries(READABILITY_PRESETS)) {
            const b = this.chip(presets, name, () => { Object.assign(t, v); apply(); });
            this.sync.push(() => b.toggleClass("is-active", Object.entries(v).every(([k, x]) => t[k as keyof ThemeStudioConfig] === x)));
        }
        const [left, right] = this.columns(parts.reading);
        this.title(left, "Behind the text");
        choose(left, "Shade", "Calms a busy picture.", VEIL_MODES, "veilMode");
        slide(left, "Shade strength", "", "veilOpacity", 0, 95);
        if (hasTheme) slide(left, "Shade blur", "", "veilBlur", 0, 24);
        choose(left, "Text", "Brighter text is easier to read.", CONTRAST_MODES, "contrast");
        if (hasTheme) {
            new Setting(left).setName("Easy to read font").setDesc("Stays on in each theme.")
                .addToggle((g) => g.setValue(t.readFont).onChange((v) => { t.readFont = v; apply(); }));
        }
        this.title(right, "Side panels and boxes");
        slide(right, "Darker side panels", "", "sidebarDarken", 0, 65);
        if (hasTheme) {
            slide(right, "Solid side panels", "100 lets nothing through.", "sidebarOpacity", 40, 100, 2);
            slide(right, "Solid boxes", "Callouts, tables and code.", "cardOpacity", 30, 98, 2);
            slide(right, "Glass blur", "", "glassBlur", 0, 28);
        }

        this.colourControls(parts.colours, isLight(), hasTheme, apply);

        if (hasTheme) {
            const [a, b] = this.columns(parts.layout);
            this.title(a, "Cards");
            new Setting(a).setName("Separate cards").setDesc("Space between the parts of the window.")
                .addToggle((g) => g.setValue(t.cards).onChange((v) => { t.cards = v; apply(); }));
            slide(a, "Space", "", "cardGap", 2, 20);
            slide(a, "Round corners", "", "cardRadius", 0, 22);
            choose(a, "Borders", "", BORDER_STYLES, "borderStyle");
            this.title(b, "Icons");
            choose(b, "Icon bar", "", RIBBON_STYLES, "ribbonStyle");
            slide(b, "Icon size", "", "ribbonZoom", 90, 200, 5);
            slide(b, "Calendar size", "For the Calendar plugin.", "calendarZoom", 80, 160, 5);

        }
        this.title(parts.layout, "Small helpers").addClass("vaultscape-part");
        const sides = this.columns(parts.layout), helpers = hasTheme ? THEME_HELPERS : [], half = Math.ceil((helpers.length + 1) / 2);
        helpers.forEach(([cls, name, desc], i) => {
            new Setting(sides[i < half ? 0 : 1]).setName(name).setDesc(desc).addToggle((g) => {
                g.setValue(!t.helpersOff.includes(cls)).onChange((v) => { t.helpersOff = t.helpersOff.filter((c) => c !== cls).concat(v ? [] : cls); apply(); });
            });
        });
        this.toggleRow(sides[1], "Centre button in the graph", "Shows the whole graph again.", "bgGraphButton", () => this.plugin.graph.sync());
        if (!hasTheme) parts.layout.createDiv({ cls: "vaultscape-note", text: "Cards, icons and more helpers need the Vaultscape theme: Settings, Appearance, Themes, Manage, then search for Vaultscape." });

        if (hasTheme) {
            this.title(parts.layout, "Wide pages").addClass("vaultscape-part");
            const [gap] = this.columns(parts.layout);
            slide(gap, "Side gap", "Space left and right of a wide page.", "wideGap", 0, 80, 2);
            const how = parts.layout.createDiv({ cls: "vaultscape-note" });
            how.append("In the properties of a note, add ", createEl("code", { text: "cssclasses" }), " with ", createEl("code", { text: "wide-page" }),
                " for the full width, ", createEl("code", { text: "no-padding" }), " for almost no gap, or ", createEl("code", { text: "no-title" }), " to hide the title.");
        }

        const foot = el.createDiv({ cls: "vaultscape-chips vaultscape-foot" });
        this.chip(foot, "Reset", () => { Object.assign(t, THEME_STUDIO_DEFAULTS, { enabled: true, helpersOff: [], readFont: t.readFont }); apply(); this.controls(); });
        this.chip(foot, "Copy as CSS", () => {
            void navigator.clipboard?.writeText(buildStandaloneSnippet(t, this.app.vault.configDir));
            new Notice("Vaultscape: copied. You can use it as a CSS snippet.");
        }, "copy").title = "For a CSS snippet that also works without this plugin.";
    }

    /* Your own colours: five colours, each with its own field. */
    private colourControls(el: HTMLElement, light: boolean, hasTheme: boolean, apply: () => void): void {
        const t = this.s.bgTheme, mode = light ? "Light" : "Dark";
        const page = light ? "customBgLight" : "customBgDark", surface = light ? "lightSurface" : "darkSurface";
        const side = `side${mode}` as const, text = `text${mode}` as const, head = `head${mode}` as const;
        const own: [string, string, () => string, () => boolean, (hex: string) => void][] = [
            ["Page", "Behind your notes", () => effectiveBgHex(t, light), () => t[surface] === "custom", (hex) => { if (hex) t[page] = hex; t[surface] = hex ? "custom" : THEME_STUDIO_DEFAULTS[surface]; }],
            ["Side panels", "Files, calendar and more", () => effectiveSideHex(t, light), () => !!t[side], (hex) => { t[side] = hex; }],
            ["Text", "The normal text", () => effectiveTextHex(t, light), () => !!t[text], (hex) => { t[text] = hex; }],
            ["Headings", "And bold text", () => effectiveH2Hex(t, light), () => !!t[head], (hex) => { t[head] = hex; }],
            ["Accent", "Links, tags and buttons", () => cleanHex(t.exactAccent) || rgbHex(this.plugin.background.accent), () => !!t.exactAccent, (hex) => { t.exactAccent = hex; }],
        ];
        this.title(el, "Your colours");
        const fields = el.createDiv({ cls: "vaultscape-fields" });
        for (const [name, about, get, isOwnColour, set] of own) {
            const box = fields.createDiv({ cls: "vaultscape-field" });
            const pick = box.createEl("input", { type: "color", attr: { "aria-label": `${name}: ${about}`, title: about } });
            pick.addEventListener("input", () => { set(pick.value); apply(); });
            box.createDiv({ cls: "vaultscape-field-name", text: name });
            const code = box.createEl("input", { type: "text", cls: "vaultscape-field-code", attr: { maxlength: 7, spellcheck: "false", "aria-label": `${name}, colour code` } });
            code.addEventListener("change", () => { const hex = cleanHex(code.value); if (hex) set(hex); apply(); });
            const back = this.iconButton(box, "vaultscape-reset", "rotate-ccw", `${name}: back to the colour of the theme`, () => { set(""); apply(); });
            this.sync.push(() => { pick.value = code.value = get(); back.toggleClass("is-off", !isOwnColour()); });
        }
        const line = el.createDiv({ cls: "vaultscape-chips" });
        const scheme = (hex: string, turn?: number) => { Object.assign(t, schemeFrom(hex, light, turn)); apply(); };
        const one = line.createEl("label", { cls: "vaultscape-one", text: "All from one colour" });
        const seed = one.createEl("input", { type: "color", cls: "vaultscape-swatch-free", attr: { "aria-label": "All five colours from one colour" } });
        seed.addEventListener("input", () => scheme(seed.value));
        this.sync.push(() => { seed.value = cleanHex(t.exactAccent) || rgbHex(this.plugin.background.accent); });
        this.chip(line, "Surprise me", () => {
            const turns = [0.09, -0.09, 0.42, 0.5, 0.33];
            scheme(hslHex(Math.random(), 0.45 + 0.4 * Math.random(), 0.6), turns[Math.floor(Math.random() * turns.length)]);
        }, "shuffle").title = "Five new colours that fit together.";
        const low = this.chip(line, "Make it readable", () => {
            const bg = effectiveBgHex(t, light);
            for (const [name, , get, , set] of own) {
                if (name === "Page" || name === "Side panels") continue;
                const now = get(), fix = readable(now, bg, name === "Text" ? 7 : 4.5);
                if (fix !== now) set(fix);
            }
            apply();
        }, "eye");
        low.title = "Some text has too little contrast. This makes those colours lighter or darker.";
        this.sync.push(() => {
            const bg = hexRgb(effectiveBgHex(t, light));
            low.toggle([effectiveTextHex(t, light), effectiveH2Hex(t, light), own[4][2]()].some((hex) => wcagContrast(hexRgb(hex), bg) < 4.5));
        });
        this.chip(line, "Save as my theme", () => { this.themeOpen = "cards"; this.naming = true; this.controls(); }, "plus").addClass("vaultscape-add");
        el.createDiv({ cls: "vaultscape-note", text: `These colours are for ${light ? "light" : "dark"} mode. The picture above shows them at once.` });

        const [left, right] = this.columns(el);
        this.title(left, "Ready colours");
        const pages = light ? LIGHT_SURFACES : DARK_SURFACES;
        const list = Object.fromEntries(Object.entries(pages).filter(([k]) => k !== "custom").map(([k, v]) => [k, { label: v.label, dots: [v.bg, v.voidBg, v.text] }]));
        this.colourChoice(left, "Page", "And panels and text.", list, () => t[surface], (v) => { Object.assign(t, { [surface]: v, [side]: "", [text]: "" }); apply(); });
        if (hasTheme) {
            const heads = Object.fromEntries(Object.entries(HEADING_PALETTES).map(([k, v]) => [k, { label: v.label, dots: light ? v.light : v.dark }]));
            this.colourChoice(left, "Headings", "", heads, () => (t[head] ? "" : t.headingPalette), (v) => { Object.assign(t, { headingPalette: v, [head]: "" }); apply(); });
        }
        this.title(right, "Accent colour");
        const swatches = right.createDiv({ cls: "vaultscape-swatches" });
        const setAccent = (hex: string) => { t.exactAccent = cleanHex(hex); apply(); };
        const follow = this.chip(swatches, "Follow Obsidian", () => setAccent(""));
        follow.addClass("vaultscape-theme");
        follow.title = "The accent colour from Settings, Appearance.";
        this.sync.push(() => follow.toggleClass("is-active", !t.exactAccent));
        for (const [name, hex] of Object.entries(EXACT_ACCENT_SWATCHES)) {
            const b = swatches.createEl("button", { cls: "vaultscape-swatch", attr: { "aria-label": name, title: name } });
            b.setCssProps({ "--vaultscape-swatch": hex });
            b.addEventListener("click", () => setAccent(hex));
            this.sync.push(() => b.toggleClass("is-active", t.exactAccent === hex));
        }
        if (hasTheme) this.choice(right, "Letters", "", TYPE_VOICES, () => t.typeVoice, (v) => { t.typeVoice = v as ThemeStudioConfig["typeVoice"]; apply(); });
    }

    /* The theme cards: a whole theme in one click. Yours stand first. */
    private themeNow(name: string, light: boolean): OwnTheme {
        return { name, light, set: cleanTheme(this.s.bgTheme), look: this.plugin.lookOf() };
    }
    private useTheme(set: Partial<ThemeStudioConfig>, scene: () => boolean): void {
        Object.assign(this.s.bgTheme, set, { enabled: true });
        this.plugin.syncThemeStudio();
        this.refresh();
        if (!this.s.bgTheme.cardScene || !scene()) this.controls();
    }
    private useOwn(o: OwnTheme): void {
        this.useTheme(o.set, () => {
            if (!o.look || !this.plugin.applyLook(o.look)) return false;
            this.preview?.setStyle();
            this.controls();
            this.drawThumbs(this.shown());
            return true;
        });
    }
    /* The text of a theme goes into the list and is used at once. */
    private takeTheme(raw: string): boolean {
        const o = decodeTheme(raw);
        if (!o) return false;
        const list = this.s.bgThemes, names = new Set(list.map((x) => x.name)), base = o.name;
        for (let i = 2; names.has(o.name); i++) o.name = `${base.slice(0, MAX_NAME - 3)} ${i}`;
        list.push(o);
        this.useOwn(o);
        const light = this.containerEl.doc.body.classList.contains("theme-light");
        new Notice(`Vaultscape: "${o.name}" is one of your themes now.${o.light === light ? "" : ` It is a ${o.light ? "light" : "dark"} theme, and Obsidian is in ${light ? "light" : "dark"} mode.`}`);
        return true;
    }
    private copyTheme(o: OwnTheme): void {
        // The name of a file of yours does not leave this vault.
        const { look, ...rest } = o;
        void navigator.clipboard?.writeText(encodeTheme(look && !isOwn(look.style) && !isOwn(look.blendStyle ?? "") ? o : rest));
        new Notice("Vaultscape: copied. Send the text to a friend, who can click Paste a theme.");
    }

    private themeCard(grid: HTMLElement, name: string, about: string, set: Partial<ThemeStudioConfig>, light: boolean, use: () => void, on: () => boolean): HTMLElement {
        const cfg = { ...this.s.bgTheme, ...set };
        const b = grid.createEl("button", { cls: "vaultscape-theme-card" }), dots = b.createDiv({ cls: "vaultscape-dots" });
        for (const hex of [effectiveBgHex(cfg, light), effectiveSideHex(cfg, light), cleanHex(cfg.exactAccent) || rgbHex(this.plugin.background.accent), effectiveH2Hex(cfg, light)]) dots.createSpan().setCssProps({ "--vaultscape-dot": hex });
        b.createDiv({ cls: "vaultscape-theme-name", text: name, attr: { title: name } });
        b.createDiv({ cls: "vaultscape-theme-about", text: about });
        b.addEventListener("click", use);
        this.sync.push(() => { const is = on(); b.toggleClass("is-active", is); b.setAttribute("aria-pressed", String(is)); });
        return b;
    }

    private themeCards(el: HTMLElement, isLight: () => boolean): void {
        const s = this.s, t = s.bgTheme, mode = isLight(), list = s.bgThemes;
        const head = this.title(el, "Your themes");
        head.addClass("has-tools");
        const tools = head.createDiv({ cls: "vaultscape-chips vaultscape-title-tools" });
        const same = (o: OwnTheme) => t.enabled && Object.entries(o.set).every(([k, v]) => t[k as keyof ThemeStudioConfig] === v);
        if (t.enabled) {
            this.chip(tools, "Save this theme", () => { this.naming = !this.naming; this.controls(); }, "plus");
            this.chip(tools, "Copy", () => this.copyTheme(list.find(same) ?? this.themeNow("Shared theme", mode)), "copy").title = "The theme that you see now, as text that you can send.";
        }
        const pasteBox = el.createDiv({ cls: "vaultscape-chips" });
        pasteBox.hide();
        this.chip(tools, "Paste a theme", () => {
            const byHand = () => {
                pasteBox.show();
                box.focus();
            };
            const clip = this.containerEl.win.navigator.clipboard ?? navigator.clipboard;
            if (!clip?.readText) { byHand(); return; }
            clip.readText().then((x) => { if (!this.takeTheme(x)) byHand(); }, byHand);
        }, "clipboard-paste").title = "Copy the text of a theme first, then click here.";
        const box = pasteBox.createEl("input", { type: "text", cls: "vaultscape-code", attr: { placeholder: "Paste the text of a theme here (VST1:...)", "aria-label": "The text of a theme" } });
        const take = () => { if (box.value.trim() && !this.takeTheme(box.value)) new Notice("Vaultscape: this is not the text of a theme."); };
        box.addEventListener("keydown", (e) => { if (e.key === "Enter") take(); });
        this.chip(pasteBox, "Use it", take);

        if (this.naming && t.enabled) {
            const line = el.createDiv({ cls: "vaultscape-chips" });
            const name = line.createEl("input", { cls: "vaultscape-look-name", type: "text", attr: { placeholder: "Name of your theme", maxlength: MAX_NAME, "aria-label": "Name of your theme" } });
            name.value = list.find(same)?.name ?? "";
            const save = () => {
                const o = this.themeNow(name.value.replace(/\s+/g, " ").trim(), mode), at = list.findIndex((x) => x.name === o.name);
                if (!o.name) { name.focus(); return; }
                if (at < 0) list.push(o); else list[at] = o;
                this.naming = false;
                this.plugin.saveSoon();
                this.controls();
            };
            name.addEventListener("keydown", (e) => {
                if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); this.naming = false; this.controls(); }
                if (e.key === "Enter" && !e.isComposing) save();
            });
            this.chip(line, "Save", save);
            window.setTimeout(() => name.focus(), 0);
        }
        if (list.length) {
            const mine = el.createDiv({ cls: "vaultscape-theme-grid" });
            for (const o of list) {
                const about = o.light === mode ? (o.look && !isOwn(o.look.style) ? STYLES[o.look.style] ?? "" : "Your theme") : `For ${o.light ? "light" : "dark"} mode`;
                const holder = mine.createDiv({ cls: "vaultscape-own-theme" });
                this.themeCard(holder, o.name, about, o.set, o.light, () => this.useOwn(o), () => same(o));
                const more = holder.createDiv({ cls: "vaultscape-own-tools" });
                this.iconButton(more, "vaultscape-x", "copy", `Copy ${o.name} as text`, () => this.copyTheme(o));
                this.iconButton(more, "vaultscape-x", "trash-2", `Delete ${o.name}`, () => {
                    const at = list.indexOf(o);
                    if (at >= 0) list.splice(at, 1);
                    this.plugin.saveSoon();
                    this.controls();
                    const note = createFragment((f) => {
                        f.appendText(`Vaultscape: "${o.name}" is deleted. `);
                        f.createEl("a", { text: "Undo", href: "#" }).addEventListener("click", (e) => { e.preventDefault(); if (!list.includes(o)) list.splice(at, 0, o); this.plugin.saveSoon(); if (this.preview) this.controls(); });
                    });
                    new Notice(note, 8000);
                });
            }
        } else if (t.enabled) el.createDiv({ cls: "vaultscape-note", text: "Nothing here yet. Choose a theme below, change it, then click Save this theme." });

        this.title(el, "Ready themes").addClass("vaultscape-part");
        const grid = el.createDiv({ cls: "vaultscape-theme-grid" });
        for (const c of THEME_CARDS.filter((x) => x.light === mode)) {
            this.themeCard(grid, c.name, c.about, c.set, mode, () => this.useTheme(c.set, () => {
                if (s.bgStyle === c.scene) return false;
                this.pick(c.scene);
                return true;
            }), () => isCard(t, c));
        }
        const rows = el.createDiv({ cls: "vaultscape-rows" });
        new Setting(rows).setName("Also change the background").setDesc("Each theme then brings its own background.")
            .addToggle((g) => g.setValue(t.cardScene).onChange((v) => { t.cardScene = v; this.changed(); }));
        el.createDiv({ cls: "vaultscape-note", text: `Obsidian is in ${mode ? "light" : "dark"} mode, so you see the ${mode ? "light" : "dark"} themes. Change the mode in Settings, Appearance.`
            + (detectVaultscapeTheme(this.containerEl.doc) ? "" : " The cards work best with the Vaultscape theme.") });
    }

    /* A small window of Obsidian on the live picture. It shows only on the Theme tab. */
    private buildMock(box: HTMLElement): void {
        const m = this.mock = box.createDiv({ cls: "vaultscape-mock", attr: { "aria-hidden": "true" } });
        const side = m.createDiv({ cls: "vaultscape-mock-side" });
        ["Projects", "Weekend plan", "Garden", "Recipes", "Travel"].forEach((x, i) => side.createDiv({ text: x, cls: i === 1 ? "is-on" : "" }));
        const note = m.createDiv({ cls: "vaultscape-mock-note" }), text = note.createDiv({ cls: "vaultscape-mock-text" });
        text.createDiv({ cls: "vaultscape-mock-h1", text: "Weekend plan" });
        text.createDiv({ cls: "vaultscape-mock-h2", text: "Saturday" });
        const p = text.createDiv({ text: "Walk round the lake, then read the " });
        p.createSpan({ cls: "vaultscape-mock-link", text: "simple bread recipe" });
        p.appendText(" before noon.");
        text.createDiv({ cls: "vaultscape-mock-box", text: "A box in your note" });
        const tags = text.createDiv({ cls: "vaultscape-mock-tags" });
        tags.createSpan({ text: "#garden" });
        tags.createSpan({ cls: "is-solid", text: "Button" });
        const right = m.createDiv({ cls: "vaultscape-mock-side is-right" });
        right.createDiv({ cls: "vaultscape-mock-h2", text: "Today" });
        ["Water the plants", "Bake bread", "Call home"].forEach((x) => right.createDiv({ text: x }));
        const dock = m.createDiv({ cls: "vaultscape-mock-dock" });
        for (const icon of ["home", "search", "calendar", "layout-grid", "settings"]) setIcon(dock.createSpan(), icon);
        this.contrast = box.createDiv({ cls: "vaultscape-mock-contrast" });
    }
    private syncMock(): void {
        const m = this.mock, on = this.open === "theme", t = this.s.bgTheme, doc = this.containerEl.doc;
        m.parentElement?.toggleClass("is-theme", on && t.enabled);
        if (this.preview) this.preview.dirty = true;
        if (!on || !t.enabled) return;
        const light = doc.body.classList.contains("theme-light"), hasTheme = detectVaultscapeTheme(doc);
        const list = light ? LIGHT_SURFACES : DARK_SURFACES, key = light ? t.lightSurface : t.darkSurface;
        const bg = effectiveBgHex(t, light), text = effectiveTextHex(t, light), h2 = effectiveH2Hex(t, light), accent = cleanHex(t.exactAccent);
        const edge = { subtle: 12, crisp: 24, minimal: 5, elevation: 0, glow: 58 }[t.borderStyle], cards = hasTheme && t.cards;
        const page = key === "custom" ? `color-mix(in srgb, ${bg}, black ${light ? 7 : 42}%)` : list[key].voidBg;
        m.setCssProps({
            "--m-bg": bg, "--m-void": page, "--m-text": text, "--m-h2": hasTheme ? h2 : text,
            "--m-accent": accent || "var(--interactive-accent)", "--m-ink": accent ? bestButtonText(accent) : "var(--text-on-accent)",
            "--m-side": effectiveSideHex(t, light),
            "--m-veil": t.veilMode === "off" ? "transparent" : `color-mix(in srgb, ${light ? bg : `color-mix(in srgb, ${bg}, black 22%)`} ${t.veilOpacity}%, transparent)`,
            "--m-box": `color-mix(in srgb, ${light ? "#ffffff" : `color-mix(in srgb, ${bg}, black 18%)`} ${t.cardOpacity}%, transparent)`,
            "--m-edge": `color-mix(in srgb, ${text} ${edge}%, transparent)`,
            "--m-shadow": t.borderStyle === "glow" ? `0 0 3px 1px color-mix(in srgb, ${text} 18%, transparent)` : "0 0 transparent",
            "--m-gap": cards ? `${Math.round(t.cardGap * 0.75)}px` : "1px", "--m-radius": cards ? `${Math.round(t.cardRadius * 0.75)}px` : "0px",
            "--m-zoom": String(t.ribbonZoom / 125),
        });
        for (const v of Object.keys(VEIL_MODES)) m.toggleClass(`veil-${v}`, v === t.veilMode);
        for (const v of Object.keys(TYPE_VOICES)) m.toggleClass(`type-${v}`, hasTheme && v === t.typeVoice);
        for (const v of Object.keys(RIBBON_STYLES)) m.toggleClass(`dock-${v}`, v === t.ribbonStyle);
        const of = (hex: string | Rgb) => wcagContrast(typeof hex === "string" ? hexRgb(hex) : hex, hexRgb(bg));
        this.contrast.empty();
        for (const [name, k] of [["Text", of(text)], ["Links", of(accent || this.plugin.background.accent)], ["Headings", of(hasTheme ? h2 : text)]] as [string, number][]) {
            const b = this.contrast.createSpan({ text: `${name} ${k.toFixed(1)}`, cls: k >= 4.5 ? "is-good" : "is-low" });
            b.title = `Contrast ${k.toFixed(1)} to 1. ${k >= 7 ? "Very good" : k >= 4.5 ? "Good" : "Low: choose another colour"}.`;
        }
    }
}
