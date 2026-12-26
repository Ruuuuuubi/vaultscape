import { AbstractInputSuggest, type App, Notice, Platform, PluginSettingTab, setIcon, Setting, type TFile, type TFolder } from "obsidian";
import type VaultscapePlugin from "./main";
import { ACCEPT, addMedia, isVideo, listMedia, mediaThumb } from "./media";
import { Preview } from "./preview";
import type { Job } from "./renderer";
import { DEFAULTS, MAX_IDLE, type VaultscapeSettings, type NumberKey, type OwnLook, paramOf, setParam, STYLE_KEYS, styleDefaults, switchStyle, type ToggleKey, TOPO_KEYS, valuesOf } from "./settings";
import { hasZoom } from "./shaders/index";
import { DITHER_MODES, POS_STYLES, START_STYLES, STYLE_ABOUT, STYLE_GROUPS, STYLE_TEXT, STYLES, TINTS } from "./styles/catalogue";
import { LOOKS } from "./styles/looks";
import { FITS, isOwn, kindOf, OWN, ownStyle, pathOf } from "./styles/own";
import { rowsOf } from "./styles/params";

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
const THUMB_VERSION = 1;
const THUMB_STORE = "vaultscape-pictures";
const THUMB_W = 240, THUMB_H = 150;
const START = "Start here", ALL = "All", MINE = "My pictures";

/* Brightness, colour strength and calm behind the text. */
const STEPS: Record<string, [number, number, number]> = { Calm: [35, 25, 70], Normal: [50, 35, 40], Bold: [80, 70, 15] };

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
    private preview: Preview | null = null;
    private cards: Record<string, HTMLElement> = {};
    private sync: (() => void)[] = [];
    private thumbs: Record<string, Thumb> | null = null;
    private thumbsChanged = false;
    private thumbFrame = 0;
    private rowId = 0;
    private topBox!: HTMLElement;
    private mineBox!: HTMLElement;
    private grid!: HTMLElement;
    private filter: () => void = () => {};
    private files: Record<string, TFile> = {};
    private thumbRun = 0;
    private closedBoxes: Set<string> | null = null;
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
        this.plugin.saveSoon();
    }
    /* Show the new values in every control, then draw and save. */
    private refresh(): void {
        this.sync.forEach((f) => f());
        this.changed();
    }

    /* A live picture, then the options that work on every style: power and
     * darkness. Below them the styles in groups, and the controls of the
     * chosen style. Each control is one line. */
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
        if (this.isNew) el.createDiv({ cls: "vaultscape-note vaultscape-welcome", text: "Choose a style below, then Calm, Normal or Bold. That is all you need. The other options are extra." });
        this.closedBoxes ??= new Set(Platform.isMobile || this.isNew ? ["power", "dark", "panels"] : ["panels"]);
        this.topBox = el.createDiv({ cls: "vaultscape-topbox" });

        // Open with the group of the current style, so the sliders are near.
        if (!this.group && this.isNew) this.group = START;
        if (!this.group) this.group = Object.keys(STYLE_GROUPS).find((g) => STYLE_GROUPS[g].includes(this.s.bgStyle)) ?? (isOwn(this.s.bgStyle) ? MINE : ALL);
        const chips = el.createDiv({ cls: "vaultscape-chips" });
        this.mineBox = el.createDiv({ cls: "vaultscape-mine" });
        this.grid = el.createDiv({ cls: "vaultscape-style-grid" });
        this.cards = {};
        const buttons: Record<string, HTMLElement> = {};
        this.filter = () => {
            this.mineBox.toggle(this.group === MINE);
            for (const [g, b] of Object.entries(buttons)) b.toggleClass("is-active", g === this.group);
            const shown = this.shown();
            for (const [st, c] of Object.entries(this.cards)) c.toggle(shown.includes(st));
        };
        for (const g of [START, ALL, ...Object.keys(STYLE_GROUPS), MINE]) {
            buttons[g] = this.chip(chips, g, () => { this.group = g; this.filter(); this.drawThumbs(this.shown()); });
        }
        for (const st of Object.values(STYLE_GROUPS).flat()) this.card(st, STYLES[st]).title = STYLE_ABOUT[st];
        this.mine();
        this.filter();
        this.ctl = el.createDiv({ cls: "vaultscape-controls" });
        this.controls();
        this.drawThumbs(this.shown());
    }

    private card(st: string, name: string): HTMLElement {
        const card = this.grid.createEl("button", { cls: "vaultscape-style-card" });
        card.createEl("img", { attr: { alt: "", width: 160, height: 100 } });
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
        switchStyle(this.s, st);
        void p.saveSettings();
        if (!this.preview) { bg.start(); return; }   // the settings are closed
        // First the live picture. The notes follow when the style is ready.
        if (this.preview.gl) { bg.hold = true; this.preview.setStyle(() => bg.start()); } else bg.start();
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
        return this.group === ALL ? all : this.group === START ? START_STYLES : this.group === MINE ? all.filter(isOwn) : STYLE_GROUPS[this.group];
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
        const show = () => { if (cache[st].url) this.cards[st]?.querySelector("img")?.setAttribute("src", cache[st].url); };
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
            key = JSON.stringify([THUMB_VERSION, valuesOf(s, st), s.bgParams[st], bg.base, bg.accent, s.bgDither, s.bgDitherMode, s.bgContrast, s.bgZoom]);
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
                // The picture follows the pointer. 0 to 100 covers the free space.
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
            // Obsidian colours its own sliders up to the thumb with this number.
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
        this.ctl.empty();
        this.sync = [];
        this.onMedia = () => {};
        this.topControls();
        for (const [k, c] of Object.entries(this.cards)) { c.toggleClass("is-active", k === st); c.setAttribute("aria-pressed", String(k === st)); }
        this.hint.setText(isPos ? "Drag to move it" : "");
        this.preview?.canvas.toggleClass("can-drag", isPos);
        const dotRow = this.styleControls(st, isPos);
        this.sharedControls(st, dotRow);
        this.sync.forEach((f) => f());
    }

    /* The controls of this style only. */
    private styleControls(st: string, isPos: boolean): HTMLElement {
        const s = this.s, rows = rowsOf(st), own = isOwn(st);
        const head = this.heading(own ? pathOf(st).split("/").pop() ?? "" : STYLES[st]);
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

        const cols = this.ctl.createDiv({ cls: "vaultscape-cols" });
        const shape = cols.createDiv({ cls: "vaultscape-rows" }), light = cols.createDiv({ cls: "vaultscape-rows" });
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
        // Only the older styles follow Zoom. A new style has its own Size.
        if (hasZoom(st)) this.valueRow(shape, "Zoom", "The same for all styles that have this slider.", "bgZoom", 40, 250, 5);

        this.colours(light);
        this.valueRow(light, own ? "Strength" : "Brightness", own ? "0 is the plain page, 100 the full picture." : "How bright the picture is. 0 is a plain page.", "bgBright", 0, 100, 1);
        this.valueRow(light, own ? "One colour" : "Colour strength", own ? "Turns the picture into the colour above. 0 keeps its own colours." : "How strong the colour above is. 0 is grey.", "bgGreen", 0, 100, 1);
        if (!own) this.valueRow(light, "Amount of colour", STYLE_TEXT[st] ?? "How much of the picture gets the colour. The rest is grey.", "bgPeak", 5, 95, 1);
        return this.valueRow(light, "Dot size", "How large each dot is.", "bgDot", 1, 8, 1);
    }

    /* For your own picture: its size and the advice, how it fills the page, mirror. */
    private ownTools(parent: HTMLElement, st: string): void {
        const note = parent.createDiv({ cls: "vaultscape-note" });
        const show = () => {
            const m = this.plugin.background.media(), [w, h] = this.pageSize();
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
            const b = line.createEl("button", { cls: "vaultscape-swatch", attr: { "aria-label": name } });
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

    /* A part that you can fold. */
    private box(parent: HTMLElement, key: string, title: string): HTMLElement {
        const box = parent.createEl("details", { cls: "vaultscape-box" });
        const closed = this.closedBoxes ?? new Set<string>();
        box.open = !closed.has(key);
        box.createEl("summary", { text: title });
        box.addEventListener("toggle", () => { if (box.open) closed.delete(key); else closed.add(key); });
        return box.createDiv({ cls: "vaultscape-rows" });
    }

    /* The options for every style, above the styles. */
    private topControls(): void {
        const s = this.s, bg = this.plugin.background, el = this.topBox;
        el.empty();
        const first = el.createDiv({ cls: "vaultscape-top vaultscape-cols" });
        new Setting(first).setName("Show the background")
            .addToggle((t) => t.setValue(s.bgEnabled).onChange((v) => { s.bgEnabled = v; this.changed(); }));
        this.valueRow(first.createDiv({ cls: "vaultscape-rows" }), "Visibility", "100 is full strength, 10 is barely visible.", "bgVis", 0, 100, 1);

        // Ready steps: brightness, colour and the fade behind the text at once.
        const line = el.createDiv({ cls: "vaultscape-chips vaultscape-steps" });
        line.createDiv({ cls: "vaultscape-steps-name", text: "Quick choice" });
        for (const [name, [bright, colour, calm]] of Object.entries(STEPS)) {
            // A picture of yours keeps its own colours.
            const own = () => isOwn(s.bgStyle);
            const b = this.chip(line, name, () => { s.bgBright = bright; if (!own()) s.bgGreen = colour; s.bgDim = calm; this.refresh(); });
            b.title = "Sets the brightness, the colour and the fade behind text.";
            this.sync.push(() => b.toggleClass("is-active", s.bgBright === bright && (own() || s.bgGreen === colour) && s.bgDim === calm));
        }

        this.chip(line, "Random style", () => this.random(), "shuffle").title = "Another style from the group that is open below.";

        const cols = el.createDiv({ cls: "vaultscape-cols vaultscape-boxes" });
        const power = this.box(cols, "power", "Power and movement"), side = cols.createDiv({ cls: "vaultscape-stack" });
        const dark = this.box(side, "dark", "Text and darkness");
        const choice = (name: string, desc: string, options: Record<string, string>, value: string, set: (v: string) => void) => {
            new Setting(power).setName(name).setDesc(desc)
                .addDropdown((d) => d.addOptions(options).setValue(value).onChange((v) => { set(v); this.changed(); }));
        };
        choice("Power saving", "Softer and less smooth.", { off: "Off", battery: "On battery", on: "Always" }, s.bgPower, (v) => { s.bgPower = v; });
        const note = power.createDiv({ cls: "vaultscape-note" });
        const showPower = () => { const x = bg.powerText(); if (note.textContent !== x) note.setText(x); };
        showPower();
        if (this.preview) this.preview.onTick = () => {
            showPower();
            // The settings can open in a window of their own.
            this.plugin.watchDocument(this.containerEl.doc);
        };
        const minutes: Record<string, string> = { 0: "Never", 1: "After 1 minute" };
        for (let m = 2; m <= MAX_IDLE; m++) minutes[m] = `After ${m} minutes`;
        choice("Pause when you are away", "Until you use Obsidian again.", minutes, String(s.bgIdle), (v) => { s.bgIdle = Number(v); });
        this.toggleRow(power, "Keep moving behind other windows", "Off: pauses in another program.", "bgAlways");
        this.toggleRow(power, "Move on the phone", "Off: a still picture, which saves battery.", "bgPhoneMotion");
        this.valueRow(power, "Speed", "100 is normal, 0 stands still.", "bgSpeedAll", 0, 300, 5);
        this.valueRow(power, "Smoothness", "Pictures per second. Lower uses less power.", "bgFps", 5, 60, 1);

        this.valueRow(dark, "Fade behind text", "Hides the picture there, for easy reading.", "bgDim", 0, 100, 1);
        this.valueRow(dark, "Darken behind text", "Keeps the picture, but darker there.", "bgDarkText", 0, 100, 1);
        this.valueRow(dark, "Text width", "For both sliders above. 100 is your text.", "bgTextW", 30, 250, 5);
        this.valueRow(dark, "Darken everything", "The whole picture. On a light theme it gets lighter.", "bgDark", 0, 100, 1);
        this.valueRow(dark, "Darken the edges", "The sides and corners of the page.", "bgEdge", 0, 100, 1);
        if (Platform.isMobile) return;
        const panels = this.box(side, "panels", "Side panels");
        this.valueRow(panels, "Picture strength", "0 keeps the panels plain.", "bgSide", 0, 100, 1);
        this.valueRow(panels, "Darkness", "Also makes the text there darker.", "bgSideDark", 0, 100, 1);
    }

    /* Below the style: dots and the second colour. */
    private sharedControls(st: string, dotRow: HTMLElement): void {
        const s = this.s, own = isOwn(st);
        this.heading("Extra effects for every style", "vaultscape-head-all");
        const cols = this.ctl.createDiv({ cls: "vaultscape-cols" });
        const left = cols.createDiv({ cls: "vaultscape-rows" }), right = cols.createDiv({ cls: "vaultscape-rows" });
        const always = st === "dither";
        const mode = new Setting(left).setName("Dot pattern").setDesc("How the dots are placed.");
        const showDots = () => { mode.settingEl.toggle(s.bgDither || always); dotRow.toggle(s.bgDither || always); };
        this.toggleRow(left, "Draw with dots", always ? "This style always uses dots." : "Like an old print or an old screen.", "bgDither", showDots);
        mode.addDropdown((d) => d.addOptions(DITHER_MODES).setValue(s.bgDitherMode).onChange((v) => { s.bgDitherMode = v; this.changed(); }));
        left.append(mode.settingEl);
        showDots();
        this.toggleRow(right, "Second colour", own ? "Works together with One colour." : "Adds the opposite colour in large, slow areas.", "bgContrast");
    }
}
