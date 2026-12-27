import { AbstractInputSuggest, type App, Notice, Platform, PluginSettingTab, setIcon, Setting, type TFile, type TFolder } from "obsidian";
import { ASTRO_PRESETS, formatAstroSummary } from "./astro";
import { ATMOS_MODES, BLEND_MODES, CIRCADIAN_LABELS, type CircadianSlot, HARMONY_MODES, hexRgb, REACT_MODES, ROTATE_OPTIONS, ROTATE_POOLS } from "./colors";
import { FOCUS_STYLES } from "./focus";
import type VaultscapePlugin from "./main";
import { ACCEPT, addMedia, isVideo, listMedia, mediaThumb } from "./media";
import { Preview } from "./preview";
import type { Job } from "./renderer";
import { DEFAULTS, MAX_IDLE, type VaultscapeSettings, type NumberKey, type OwnLook, paramOf, type SceneRule, setParam, STYLE_KEYS, styleDefaults, switchStyle, type ToggleKey, TOPO_KEYS, valuesOf } from "./settings";
import { hasZoom } from "./shaders/index";
import { DITHER_MODES, FEEL_PRESETS, POS_STYLES, START_STYLES, STYLE_ABOUT, STYLE_GROUPS, STYLE_TEXT, STYLES, TINTS } from "./styles/catalogue";
import { LOOKS } from "./styles/looks";
import { FITS, isOwn, kindOf, OWN, ownStyle, pathOf } from "./styles/own";
import { rowsOf } from "./styles/params";
import { BORDER_STYLES, buildStandaloneSnippet, cleanHex, CONTRAST_MODES, DARK_SURFACES, detectVaultscapeTheme, effectiveBgHex, effectiveTextHex, EXACT_ACCENT_SWATCHES, HEADING_PALETTES, LIGHT_SURFACES, READABILITY_PRESETS, RIBBON_STYLES, THEME_HELPERS, THEME_STUDIO_DEFAULTS, type ThemeStudioConfig, TYPE_VOICES, VEIL_MODES, wcagContrast } from "./theme-studio";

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
const THUMB_VERSION = 3;
const THUMB_STORE = "vaultscape-pictures";
const THUMB_W = 240, THUMB_H = 150;
const START = "Start here", FAVS = "Favourites", ALL = "All", MINE = "My pictures";

/* The parts of the page. */
const TABS = { style: "Style", power: "Power", reading: "Reading", effects: "Effects", auto: "Automatic", theme: "Theme" };
type Tab = keyof typeof TABS;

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
    private readonly opened = new Set<string>();
    private preview: Preview | null = null;
    private cards: Record<string, HTMLElement> = {};
    private tabs: Record<string, HTMLElement> = {};
    private panes: Record<string, HTMLElement> = {};
    private sync: (() => void)[] = [];
    private thumbs: Record<string, Thumb> | null = null;
    private thumbsChanged = false;
    private thumbFrame = 0;
    private rowId = 0;
    private topBox!: HTMLElement;
    private mineBox!: HTMLElement;
    private grid!: HTMLElement;
    private emptyNote!: HTMLElement;
    private filter: () => void = () => {};
    private files: Record<string, TFile> = {};
    private thumbRun = 0;
    private onMedia: () => void = () => {};
    private hint!: HTMLElement;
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
        window.cancelAnimationFrame(this.thumbFrame);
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

    /* A live picture, two controls for everything, then six tabs. */
    display(): void {
        this.closePreview();
        const el = this.containerEl, bg = this.plugin.background;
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
        this.preview = new Preview(this.plugin, canvas);
        this.dragOn(canvas);
        bg.onMedia = () => { if (this.preview) this.preview.dirty = true; this.onMedia(); };

        if (this.isNew) el.createDiv({ cls: "vaultscape-note vaultscape-welcome", text: "Click a picture below. That is all you need. The rest is optional." });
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
    }

    private card(st: string, name: string): HTMLElement {
        const card = this.grid.createEl("button", { cls: "vaultscape-style-card" });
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
            if (isVideo(f.path)) setIcon(card.createDiv({ cls: "vaultscape-film", attr: { "aria-label": "Video" } }), "play");
        }
        for (const [st, c] of Object.entries(this.cards)) c.toggleClass("is-active", st === s.bgStyle);
        box.createDiv({ cls: "vaultscape-note", text: (files.length ? "" : "No pictures here yet. ")
            + `Best size for this window: ${w} x ${h} pixels or more. JPG, PNG, WebP, AVIF, GIF, MP4 and WebM work. A video of 10 to 30 seconds, without sound and below 50 MB, is light. Added files are copied into the folder, so they sync with the vault.` });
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

    /* One small picture per frame, so the page opens at once. A picture is
     * kept until the values or the colours of its style change. */
    private drawThumbs(list: string[]): void {
        window.cancelAnimationFrame(this.thumbFrame);
        const bg = this.plugin.background, s = this.s, left = [...new Set(list)].filter((k) => !isOwn(k));
        this.thumbs ??= (this.app.loadLocalStorage(THUMB_STORE) as Record<string, Thumb> | null) ?? {};
        const cache = this.thumbs;
        if (!bg.base) bg.readColours();
        let job: Job | null = null, st = "", key = "";
        const show = () => { if (cache[st]?.url) this.cards[st]?.querySelector("img")?.setAttribute("src", cache[st].url); };
        const next = () => {
            this.thumbFrame = window.requestAnimationFrame(next);
            if (job) {
                if (!bg.thumbGl) { job = null; return; }
                if (!bg.ready(bg.thumbGl.gl, job)) return;
                cache[st] = { key, url: bg.thumb(st, THUMB_W, THUMB_H, job) };
                job = null;
                this.thumbsChanged = true;
                show();
                return;
            }
            // Wait for the style that you clicked: that one goes first.
            if (this.preview?.job) return;
            const following = left.shift();
            if (following === undefined) {
                window.cancelAnimationFrame(this.thumbFrame);
                bg.thumbDone();
                void this.drawOwnThumbs(list.filter(isOwn));
                if (this.thumbsChanged) this.app.saveLocalStorage(THUMB_STORE, cache);
                this.thumbsChanged = false;
                return;
            }
            st = following;
            key = JSON.stringify([THUMB_VERSION, valuesOf(s, st), s.bgParams[st], bg.base, bg.accent, s.bgDither, s.bgDitherMode, s.bgHarmony, s.bgTint2, s.bgZoom]);
            if (cache[st]?.key === key) { show(); return; }
            job = bg.thumbStart(st, THUMB_W, THUMB_H);
        };
        this.thumbFrame = window.requestAnimationFrame(next);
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
            this.sync.push(() => d.setValue(String(paramOf(this.s, st, OWN.fit))));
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
            this.choice(left, "Dot pattern", "How the dots are placed.", DITHER_MODES, () => s.bgDitherMode, (v) => { s.bgDitherMode = v; }),
            this.valueRow(left, "Dot size", "How large each dot is.", "bgDot", 1, 8, 1));
        this.choice(left, "Weather and light", "On top of the style.", ATMOS_MODES, () => s.bgAtmos, (v) => { s.bgAtmos = v; again(); });
        only(() => s.bgAtmos !== "off", this.valueRow(left, "Its strength", "", "bgAtmosStrength", 10, 100, 5));
        this.choice(left, "Second style", "Mixed with this one. Uses more power.", { "": "None", ...STYLES }, () => s.bgBlendStyle, (v) => { s.bgBlendStyle = v; again(); });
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
        const apply = () => { this.plugin.syncThemeStudio(); this.refresh(); };
        const top = el.createDiv({ cls: "vaultscape-rows" });
        new Setting(top).setName("Change the colours of Obsidian").setDesc("Off: your theme stays as it is.")
            .addToggle((g) => g.setValue(t.enabled).onChange((v) => { t.enabled = v; apply(); this.controls(); }));
        if (!t.enabled) {
            el.createDiv({ cls: "vaultscape-note", text: "This is optional. It works with each theme, and best with the Vaultscape theme." });
            return;
        }
        const presets = el.createDiv({ cls: "vaultscape-chips vaultscape-looks" });
        for (const [name, v] of Object.entries(READABILITY_PRESETS)) {
            const b = this.chip(presets, name, () => { Object.assign(t, v); apply(); });
            this.sync.push(() => b.toggleClass("is-active", Object.entries(v).every(([k, x]) => t[k as keyof ThemeStudioConfig] === x)));
        }
        type NumKey = { [K in keyof ThemeStudioConfig]: ThemeStudioConfig[K] extends number ? K : never }[keyof ThemeStudioConfig];
        type TextKey = { [K in keyof ThemeStudioConfig]: ThemeStudioConfig[K] extends string ? K : never }[keyof ThemeStudioConfig];
        const slide = (parent: HTMLElement, name: string, desc: string, key: NumKey, min: number, max: number, step = 1) =>
            this.row(parent, { name, desc, min, max, step, def: THEME_STUDIO_DEFAULTS[key], get: () => t[key], set: (v) => { t[key] = v; this.plugin.syncThemeStudio(); } });
        const choose = (parent: HTMLElement, name: string, desc: string, options: Record<string, string>, key: TextKey, after?: () => void) =>
            this.choice(parent, name, desc, options, () => t[key], (v) => { Object.assign(t, { [key]: v }); this.plugin.syncThemeStudio(); after?.(); });
        const names = (list: Record<string, { label: string }>) => Object.fromEntries(Object.entries(list).map(([k, v]) => [k, v.label]));

        const [left, right] = this.columns(el);
        this.title(left, "Reading");
        choose(left, "Shade behind the text", "Makes a busy picture calm there.", VEIL_MODES, "veilMode");
        slide(left, "Shade strength", "", "veilOpacity", 0, 95);
        slide(left, "Darker side panels", "", "sidebarDarken", 0, 65);
        choose(left, "Text", "Brighter text is easier to read.", CONTRAST_MODES, "contrast");
        const contrast = left.createDiv({ cls: "vaultscape-note" });
        this.sync.push(() => {
            const light = doc.body.classList.contains("theme-light"), k = wcagContrast(hexRgb(effectiveTextHex(t, light)), hexRgb(effectiveBgHex(t, light)));
            contrast.setText(`Contrast of the text: ${k.toFixed(1)} to 1 (${k >= 7 ? "very good" : k >= 4.5 ? "good" : "low"}).`);
        });

        this.title(right, "Colours");
        const line = right.createDiv({ cls: "vaultscape-swatches" });
        const setAccent = (hex: string) => { t.exactAccent = cleanHex(hex); apply(); };
        const follow = this.chip(line, "Follow Obsidian", () => setAccent(""));
        follow.addClass("vaultscape-theme");
        follow.title = "The accent colour from Settings, Appearance.";
        this.sync.push(() => follow.toggleClass("is-active", !t.exactAccent));
        for (const [name, hex] of Object.entries(EXACT_ACCENT_SWATCHES)) {
            const b = line.createEl("button", { cls: "vaultscape-swatch", attr: { "aria-label": name, title: name } });
            b.setCssProps({ "--vaultscape-swatch": hex });
            b.addEventListener("click", () => setAccent(hex));
            this.sync.push(() => b.toggleClass("is-active", t.exactAccent === hex));
        }
        const free = line.createEl("input", { type: "color", cls: "vaultscape-swatch-free", attr: { "aria-label": "Your own accent colour", title: "Your own colour" } });
        free.addEventListener("input", () => setAccent(free.value));
        this.sync.push(() => { free.value = cleanHex(t.exactAccent) || "#31b991"; });

        const page = (name: string, list: Record<string, { label: string }>, key: "darkSurface" | "lightSurface", own: "customBgDark" | "customBgLight") => {
            choose(right, name, "", names(list), key, () => this.sync.forEach((f) => f()));
            const row = new Setting(right).setName("Your own colour");
            const pick = row.controlEl.createEl("input", { type: "color", cls: "vaultscape-swatch-free", attr: { "aria-label": `${name}, your own colour` } });
            pick.value = cleanHex(t[own]) || THEME_STUDIO_DEFAULTS[own];
            pick.addEventListener("input", () => { t[own] = pick.value; apply(); });
            this.sync.push(() => row.settingEl.toggle(t[key] === "custom"));
        };
        page("Dark page", DARK_SURFACES, "darkSurface", "customBgDark");
        page("Light page", LIGHT_SURFACES, "lightSurface", "customBgLight");
        if (hasTheme) {
            choose(right, "Headings", "", names(HEADING_PALETTES), "headingPalette");
            choose(right, "Letters", "", TYPE_VOICES, "typeVoice");
        }

        if (hasTheme) {
            const [a, b] = this.columns(this.fold(el, "cards", "Cards, borders and glass"));
            new Setting(a).setName("Separate cards").setDesc("Space between the parts of the window.")
                .addToggle((g) => g.setValue(t.cards).onChange((v) => { t.cards = v; apply(); }));
            slide(a, "Space", "", "cardGap", 2, 20);
            slide(a, "Round corners", "", "cardRadius", 0, 22);
            choose(a, "Borders", "", BORDER_STYLES, "borderStyle");
            choose(a, "Icon bar", "", RIBBON_STYLES, "ribbonStyle");
            slide(a, "Icon size", "", "ribbonZoom", 90, 160, 5);
            slide(b, "Glass blur", "", "glassBlur", 0, 28);
            slide(b, "Blur behind the text", "", "veilBlur", 0, 24);
            slide(b, "Solid side panels", "100 lets nothing through.", "sidebarOpacity", 40, 100, 2);
            slide(b, "Solid boxes", "Callouts, tables and code.", "cardOpacity", 30, 98, 2);

            const sides = this.columns(this.fold(el, "helpers", "Buttons and small helpers")), half = Math.ceil(THEME_HELPERS.length / 2);
            THEME_HELPERS.forEach(([cls, name, desc], i) => {
                new Setting(sides[i < half ? 0 : 1]).setName(name).setDesc(desc).addToggle((g) => {
                    g.setValue(t.helpers.includes(cls)).onChange((v) => { t.helpers = t.helpers.filter((c) => c !== cls).concat(v ? cls : []); apply(); });
                });
            });
            slide(sides[1], "Calendar size", "", "calendarZoom", 80, 160, 5);
        }
        const foot = el.createDiv({ cls: "vaultscape-chips" });
        this.chip(foot, "Reset", () => { Object.assign(t, THEME_STUDIO_DEFAULTS, { enabled: true, helpers: [] }); apply(); this.controls(); });
        this.chip(foot, "Copy as CSS", () => {
            void navigator.clipboard?.writeText(buildStandaloneSnippet(t, this.app.vault.configDir));
            new Notice("Vaultscape: copied. You can use it as a CSS snippet.");
        }, "copy").title = "For a CSS snippet that also works without this plugin.";
    }
}
