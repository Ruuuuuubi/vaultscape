import { debounce, getAllTags, normalizePath, Notice, Plugin, TFile } from "obsidian";
import { ATMOS_MODES, BLEND_MODES, HARMONY_MODES, circadianSlotForHour, decodePreset, encodePreset, type PresetPayload } from "./colors";
import { exportWallpaperLoop, exportWallpaperPng } from "./export";
import { FocusTimer } from "./focus";
import { BarTimer } from "./bar-timer";
import { GraphButton } from "./graph";
import { listMedia } from "./media";
import { styleDisplayName, VaultscapePickerModal } from "./picker";
import { Background } from "./renderer";
import { forgetStyle, hasStyle, paramOf, readSettings, renameStyle, setParam, switchStyle, type VaultscapeSettings } from "./settings";
import { VaultscapeSettingTab } from "./settings-tab";
import { DITHER_MODES, FEEL_PRESETS, type FeelPreset, STYLE_GROUPS, STYLES } from "./styles/catalogue";
import { isOwn, ownStyle } from "./styles/own";
import { rowsOf } from "./styles/params";
import { applyThemeStudio, clearThemeStudio, cleanHex } from "./theme-studio";

const USE_EVENTS = ["pointermove", "pointerdown", "keydown", "wheel", "touchmove"] as const;

export default class VaultscapePlugin extends Plugin {
    settings!: VaultscapeSettings;
    background!: Background;
    focus!: FocusTimer;
    tab!: VaultscapeSettingTab;
    readonly saveSoon = debounce(() => { void this.saveSettings(); }, 250, true);
    private readonly watched = new WeakSet<Document>();
    private readonly studioDocs = new Set<Document>();
    private pointerAt = "";
    private unloaded = false;
    private statusEl: HTMLElement | null = null;
    graph!: GraphButton;
    private barTimer!: BarTimer;
    private lastRotate = Date.now();
    private lastRotateDay = new Date().toDateString();

    async onload(): Promise<void> {
        this.settings = readSettings(await this.loadData());
        this.focus = new FocusTimer(
            () => this.settings.bgFocusMin,
            () => this.settings.bgBreakMin,
            (ended, next) => {
                new Notice(ended === "focus" ? `Vaultscape: time for a break of ${this.settings.bgBreakMin} minutes.` : `Vaultscape: back to work for ${this.settings.bgFocusMin} minutes.`);
                this.background.changed();
                this.updateStatusBar();
                void next;
            },
        );
        this.background = new Background(this);
        this.tab = new VaultscapeSettingTab(this.app, this);
        this.addSettingTab(this.tab);

        this.addCommand({ id: "random-style", name: "Change to a random style", callback: () => this.tab.random() });
        this.addCommand({ id: "random-favorite", name: "Change to a random favourite", callback: () => this.randomFrom("favorites") });
        this.addCommand({ id: "next-style", name: "Next style", callback: () => this.stepStyle(1) });
        this.addCommand({ id: "prev-style", name: "Previous style", callback: () => this.stepStyle(-1) });
        this.addCommand({ id: "pick-style", name: "Choose a style", callback: () => new VaultscapePickerModal(this.app, this).open() });
        this.addCommand({ id: "toggle-background", name: "Show or hide the background", callback: () => {
            this.settings.bgEnabled = !this.settings.bgEnabled;
            this.background.update();
            this.updateStatusBar();
            this.saveSoon();
        } });
        this.addCommand({ id: "toggle-pause", name: "Pause or resume movement", callback: () => {
            this.background.paused = !this.background.paused;
            this.background.changed();
            this.updateStatusBar();
            new Notice(this.background.paused ? "Vaultscape: the movement stops." : "Vaultscape: the movement continues.");
        } });
        this.addCommand({ id: "toggle-favorite", name: "Add this style to the favourites, or remove it", callback: () => {
            const st = this.background.activeStyle();
            const starred = this.toggleFavorite(st);
            new Notice(`Vaultscape: ${styleDisplayName(st)} is ${starred ? "a favourite now" : "not a favourite any more"}.`);
        } });
        this.addCommand({ id: "copy-preset", name: "Copy this look as text", callback: () => {
            const code = this.exportPresetCode();
            void navigator.clipboard?.writeText(code);
            new Notice("Vaultscape: copied. Send the text to a friend.");
        } });
        this.addCommand({ id: "toggle-focus", name: "Start or pause the focus timer", callback: () => this.toggleFocus() });
        this.addCommand({ id: "reset-focus", name: "Stop the focus timer", callback: () => this.stopFocus() });
        this.graph = new GraphButton(this);
        this.addCommand({ id: "center-graph", name: "Centre the graph", checkCallback: (checking) => this.graph.command(checking) });
        this.addCommand({ id: "export-wallpaper", name: "Save the background as a picture", callback: () => {
            void exportWallpaperPng(this.app, this.background, this.settings.bgFolder, 2560, 1440);
        } });
        this.addCommand({ id: "cycle-feel", name: "Next overall feel", callback: () => {
            const next = FEEL_PRESETS[(FEEL_PRESETS.findIndex((f) => this.hasFeel(f)) + 1) % FEEL_PRESETS.length];
            this.applyFeel(next);
            this.background.update();
            this.saveSoon();
            new Notice(`Vaultscape: ${next.name}. ${next.desc}`);
        } });

        this.register(() => {
            this.unloaded = true;
            this.background.stop();
            this.background.dropMedia();
            const removed = [...this.studioDocs].filter((doc) => clearThemeStudio(doc));
            this.studioDocs.clear();
            // The Style Settings plugin then sets its own choices again.
            if (removed.length) this.app.workspace.trigger("parse-style-settings");
        });
        // When Obsidian starts, it loads the plugins before the layout. Until
        // the layout is ready, workspace.rootSplit is null.
        this.app.workspace.onLayoutReady(() => { if (!this.unloaded) this.begin(); });
    }

    private begin(): void {
        const { workspace } = this.app;
        this.studioDocs.add(workspace.rootSplit.doc);
        applyThemeStudio(workspace.rootSplit.doc, this.settings.bgTheme);
        this.background.start();
        this.watchDocument(workspace.rootSplit.doc);
        this.barTimer = new BarTimer(this);
        this.setupStatusBar();
        this.applyNoteRules();
        this.graph.sync();
        this.registerEvent(workspace.on("layout-change", () => { this.graph.sync(); this.barTimer.sync(); }));
        this.register(() => { this.graph.remove(); this.barTimer.remove(); });

        // A film in a hidden window costs power and nobody sees it.
        this.registerDomEvent(workspace.rootSplit.doc, "visibilitychange", () => { if (workspace.rootSplit.doc.hidden) this.background.pauseMedia(); });
        this.registerEvent(this.app.vault.on("rename", (file, old) => {
            const s = this.settings;
            if (file instanceof TFile) {
                if (!renameStyle(s, ownStyle(old), ownStyle(file.path))) return;
                this.background.changed();
            } else if (s.bgFolder === old) s.bgFolder = file.path; else return;
            this.saveSoon();
        }));
        this.registerEvent(this.app.vault.on("delete", (file) => {
            const st = ownStyle(file.path), shown = this.background.activeStyle() === st;
            if (!forgetStyle(this.settings, st)) return;
            this.saveSoon();
            if (shown) { this.background.overrideStyle = null; this.background.start(true); }
            this.applyNoteRules();
        }));
        this.registerEvent(this.app.vault.on("modify", (file) => {
            if (this.background.activeStyle() !== ownStyle(file.path)) return;
            this.background.dropMedia();
            this.background.changed();
        }));
        // Read the colours after the change settles, and once more a second
        // later. Right at the event, a theme can still give the old colour.
        const read = () => {
            for (const doc of this.studioDocs) applyThemeStudio(doc, this.settings.bgTheme);
            if (this.background.gl) this.background.readColours();
        };
        const soon = debounce(read, 300, true), later = debounce(read, 1300, true);
        this.registerEvent(workspace.on("css-change", () => { soon(); later(); }));
        this.register(() => { soon.cancel(); later.cancel(); });
        this.registerEvent(workspace.on("window-open", (win) => {
            this.studioDocs.add(win.doc);
            applyThemeStudio(win.doc, this.settings.bgTheme);
            this.watchDocument(win.doc);
        }));
        // Dynamic per-note frontmatter & folder/tag rules.
        if (workspace.on) {
            this.registerEvent(workspace.on("active-leaf-change", () => this.applyNoteRules()));
        }
        if (this.app.metadataCache?.on) {
            this.registerEvent(this.app.metadataCache.on("changed", (file) => {
                if (file === workspace.getActiveFile?.()) this.applyNoteRules();
            }));
        }
        // Lightweight auto-rotation heartbeat (checks once every 30s).
        const rotId = window.setInterval(() => this.checkAutoRotate(), 30000);
        this.register(() => window.clearInterval(rotId));
        // Lightweight Focus / Pomodoro status bar ticker (only active while running).
        const focusId = window.setInterval(() => {
            if (!this.focus.running) return;
            this.focus.step(performance.now());
            this.updateStatusBar();
            this.background.changed();
        }, 1000);
        this.register(() => window.clearInterval(focusId));
    }

    /* The overall feel: shared values only, so it stays when you change the style. */
    applyFeel(f: FeelPreset): void {
        const s = this.settings, t = s.bgTheme;
        Object.assign(s, { bgVis: f.vis, bgDim: f.dim, bgSpeedAll: f.speed, bgFps: f.fps, bgSide: f.side });
        if (!t.enabled) return;
        Object.assign(t, { veilOpacity: f.veilOpacity, sidebarDarken: f.sidebarDarken });
        this.syncThemeStudio();
    }
    hasFeel(f: FeelPreset): boolean {
        const s = this.settings;
        return s.bgVis === f.vis && s.bgDim === f.dim && s.bgSpeedAll === f.speed && s.bgFps === f.fps && s.bgSide === f.side;
    }

    syncThemeStudio(): void {
        const rootDoc = this.app.workspace.rootSplit?.doc;
        if (rootDoc) this.studioDocs.add(rootDoc);
        const { bgTheme } = this.settings;
        let removed = false;
        for (const doc of this.studioDocs) {
            if (bgTheme.enabled) applyThemeStudio(doc, bgTheme);
            else if (clearThemeStudio(doc)) removed = true;
        }
        // The Style Settings plugin then sets its own choices again.
        if (removed) this.app.workspace.trigger("parse-style-settings");
        if (this.background.gl || this.background.root) this.background.readColours();
    }

    async saveWallpaperPng(width = 2560, height = 1440): Promise<string | null> {
        return exportWallpaperPng(this.app, this.background, this.settings.bgFolder, width, height);
    }

    async saveWallpaperLoop(seconds = 6): Promise<string | null> {
        return exportWallpaperLoop(this.app, this.background, this.settings.bgFolder, seconds, 1920, 1080);
    }

    async saveSettings(): Promise<void> {
        await this.saveData(this.settings);
    }

    /* Applies a style permanently (and clears any active note override until note changes). */
    applyStyle(st: string, crossfade = true): void {
        if (!hasStyle(st)) return;
        this.background.overrideStyle = null;
        this.background.overrideOff = false;
        switchStyle(this.settings, st);
        void this.saveSettings();
        this.background.start(crossfade);
        this.updateStatusBar();
    }

    /* Live preview from the Quick Style Picker without writing to disk yet. */
    previewStyleLive(st: string): void {
        if (!hasStyle(st)) return;
        switchStyle(this.settings, st);
        this.background.start(true);
        this.updateStatusBar();
    }

    toggleFavorite(st: string): boolean {
        const list = this.settings.bgFavorites;
        const idx = list.indexOf(st);
        if (idx >= 0) {
            list.splice(idx, 1);
            this.saveSoon();
            return false;
        }
        list.push(st);
        this.saveSoon();
        return true;
    }

    private stepStyle(delta: number): void {
        const all = Object.values(STYLE_GROUPS).flat();
        const cur = all.indexOf(this.settings.bgStyle);
        const next = all[(cur + delta + all.length) % all.length];
        if (next) this.applyStyle(next, true);
    }

    randomFrom(pool: string): void {
        let list: string[] = [];
        if (pool === "favorites" && this.settings.bgFavorites.length) {
            list = this.settings.bgFavorites.filter(hasStyle);
        } else if (pool === "own") {
            list = listMedia(this.app, this.settings.bgFolder).map((f) => ownStyle(f.path));
        } else if (pool === "group") {
            const g = Object.keys(STYLE_GROUPS).find((k) => STYLE_GROUPS[k].includes(this.settings.bgStyle));
            list = g ? STYLE_GROUPS[g] : Object.values(STYLE_GROUPS).flat();
        }
        if (!list.length) list = Object.values(STYLE_GROUPS).flat();
        const choices = list.filter((st) => st !== this.settings.bgStyle);
        const pick = (choices.length ? choices : list)[Math.floor(Math.random() * (choices.length || list.length))];
        if (pick) this.applyStyle(pick, true);
    }

    /* The active style with its values, as one line of text. */
    exportPresetCode(): string { return encodePreset(this.lookOf()); }
    lookOf(): PresetPayload {
        const s = this.settings, st = s.bgStyle;
        return {
            style: st,
            p: isOwn(st) ? undefined : rowsOf(st).map((_, i) => paramOf(s, st, i)),
            tint: s.bgTint || undefined,
            harmony: s.bgHarmony !== "off" ? s.bgHarmony : undefined,
            tint2: s.bgHarmony === "custom" ? s.bgTint2 : undefined,
            atmos: s.bgAtmos !== "off" ? s.bgAtmos : undefined,
            atmosStr: s.bgAtmos !== "off" ? s.bgAtmosStrength : undefined,
            blendStyle: s.bgBlendStyle || undefined,
            blendMode: s.bgBlendStyle ? s.bgBlendMode : undefined,
            blendMix: s.bgBlendStyle ? s.bgBlendMix : undefined,
            grain: s.bgGrain || undefined,
            bright: s.bgBright,
            green: s.bgGreen,
            dith: s.bgDither || undefined,
            dmode: s.bgDither ? s.bgDitherMode : undefined,
        };
    }

    /* Applies a shareable VS2:... preset string, returning true on success. */
    importPresetCode(raw: string): boolean {
        const data = decodePreset(raw);
        return !!data && this.applyLook(data);
    }
    applyLook(data: PresetPayload): boolean {
        if (!hasStyle(data.style)) return false;
        const s = this.settings;
        if (s.bgStyle !== data.style) switchStyle(s, data.style);
        if (Array.isArray(data.p)) {
            const rows = rowsOf(data.style);
            data.p.forEach((v, i) => {
                if (typeof v === "number" && Number.isFinite(v) && rows[i]) {
                    setParam(s, data.style, i, Math.min(rows[i][3], Math.max(rows[i][2], v)));
                }
            });
        }
        s.bgTint = typeof data.tint === "string" ? cleanHex(data.tint) : "";
        s.bgHarmony = typeof data.harmony === "string" && data.harmony in HARMONY_MODES ? data.harmony : "off";
        s.bgContrast = s.bgHarmony !== "off";
        if (typeof data.tint2 === "string") s.bgTint2 = cleanHex(data.tint2) || s.bgTint2;
        s.bgAtmos = typeof data.atmos === "string" && data.atmos in ATMOS_MODES ? data.atmos : "off";
        if (typeof data.atmosStr === "number") s.bgAtmosStrength = Math.min(100, Math.max(0, Math.round(data.atmosStr)));
        s.bgBlendStyle = typeof data.blendStyle === "string" && hasStyle(data.blendStyle) ? data.blendStyle : "";
        s.bgBlendMode = typeof data.blendMode === "string" && data.blendMode in BLEND_MODES ? data.blendMode : "screen";
        if (typeof data.blendMix === "number") s.bgBlendMix = Math.min(100, Math.max(5, Math.round(data.blendMix)));
        s.bgGrain = typeof data.grain === "number" ? Math.min(100, Math.max(0, Math.round(data.grain))) : 0;
        if (typeof data.bright === "number") s.bgBright = Math.min(100, Math.max(0, Math.round(data.bright)));
        if (typeof data.green === "number") s.bgGreen = Math.min(100, Math.max(0, Math.round(data.green)));
        s.bgDither = Boolean(data.dith);
        if (typeof data.dmode === "string" && data.dmode in DITHER_MODES) s.bgDitherMode = data.dmode;
        this.background.overrideStyle = null;
        this.background.overrideOff = false;
        void this.saveSettings();
        this.background.start(true);
        this.updateStatusBar();
        return true;
    }

    private checkAutoRotate(): void {
        if (this.settings.bgCircadian) this.applyNoteRules();
        const mins = this.settings.bgRotate;
        if (!mins || !this.settings.bgEnabled || this.background.paused || this.background.idle()) return;
        if (this.background.overrideStyle || this.background.overrideOff) return;
        if (mins >= 1440) {
            const today = new Date().toDateString();
            if (today === this.lastRotateDay) return;
            this.lastRotateDay = today;
            this.lastRotate = Date.now();
            this.randomFrom(this.settings.bgRotateFrom);
            return;
        }
        if (Date.now() - this.lastRotate >= mins * 60000) {
            this.lastRotate = Date.now();
            this.randomFrom(this.settings.bgRotateFrom);
        }
    }

    /* Resolves a style ID from either a canonical id ("fjord"), an own path, or a
     * friendly display name ("Black hole", "Zen garden"). */
    resolveStyleName(raw: unknown): { style: string | null; off: boolean } {
        if (raw === false) return { style: null, off: true };
        if (typeof raw !== "string") return { style: null, off: false };
        const clean = raw.trim();
        if (!clean) return { style: null, off: false };
        const low = clean.toLowerCase();
        if (low === "off" || low === "none" || low === "false") return { style: null, off: true };
        if (hasStyle(clean)) return { style: clean, off: false };
        if (hasStyle(low)) return { style: low, off: false };
        for (const [id, name] of Object.entries(STYLES)) {
            if (name.toLowerCase() === low) return { style: id, off: false };
        }
        return { style: null, off: false };
    }

    /* Evaluates active note frontmatter (`vaultscape:`), folder/tag scene rules,
     * and optional Circadian time-of-day mood (in that priority order). */
    applyNoteRules(): void {
        const s = this.settings;
        const file = this.app.workspace.getActiveFile?.();
        if (file && (s.bgFrontmatter || s.bgRules.length)) {
            const cache = this.app.metadataCache?.getFileCache?.(file);
            if (s.bgFrontmatter && cache?.frontmatter) {
                const fm = cache.frontmatter as Record<string, unknown>;
                const raw = fm.vaultscape ?? fm["vaultscape-style"];
                if (raw !== undefined) {
                    const res = this.resolveStyleName(raw);
                    if (res.off || res.style) {
                        this.background.setOverride(res.style, res.off);
                        this.updateStatusBar();
                        return;
                    }
                }
            }
            if (s.bgRules.length) {
                const filePath = normalizePath(file.path).toLowerCase();
                const tags = cache ? (getAllTags(cache) ?? []).map((x) => x.replace(/^#/, "").toLowerCase()) : [];
                for (const rule of s.bgRules) {
                    const target = rule.match.trim().replace(/^#/, "").toLowerCase();
                    if (!target) continue;
                    const hit = rule.kind === "folder"
                        ? filePath.startsWith(normalizePath(target) + "/") || filePath === normalizePath(target)
                        : tags.some((tg) => tg === target || tg.startsWith(target + "/"));
                    if (hit) {
                        const res = this.resolveStyleName(rule.style);
                        if (res.off || res.style) {
                            this.background.setOverride(res.style, res.off);
                            this.updateStatusBar();
                            return;
                        }
                    }
                }
            }
        }
        if (s.bgCircadian) {
            const slot = circadianSlotForHour(new Date().getHours());
            const res = this.resolveStyleName(s.bgCircadianSlots[slot]);
            if (res.off || res.style) {
                this.background.setOverride(res.style, res.off);
                this.updateStatusBar();
                return;
            }
        }
        this.background.setOverride(null, false);
        this.updateStatusBar();
    }

    private setupStatusBar(): void {
        if (typeof this.addStatusBarItem !== "function") return;
        this.statusEl = this.addStatusBarItem();
        this.statusEl.addClass("vaultscape-status", "mod-clickable");
        this.statusEl.setAttribute("aria-label", "Click to choose a style. Right-click for a random one.");
        this.statusEl.addEventListener("click", () => new VaultscapePickerModal(this.app, this).open());
        this.statusEl.addEventListener("contextmenu", (e) => { e.preventDefault(); this.tab.random(); });
        this.updateStatusBar();
    }

    toggleFocus(): void {
        const res = this.focus.toggle();
        this.background.changed();
        this.updateStatusBar();
        new Notice(res === "started" ? `Vaultscape: work for ${this.settings.bgFocusMin} minutes.` : `Vaultscape: the focus timer ${res === "paused" ? "waits" : "continues"}.`);
    }
    stopFocus(): void {
        this.focus.reset();
        this.background.changed();
        this.updateStatusBar();
        new Notice("Vaultscape: the focus timer is off.");
    }

    updateStatusBar(): void {
        this.barTimer?.sync();
        if (!this.statusEl) return;
        // The time stands in the icon bar or in the status bar, not in both.
        const fSnap = this.focus.snapshot(), label = this.barTimer?.shown ? "" : fSnap.label;
        const show = this.settings.bgStatusBar || !!label;
        this.statusEl.toggle(show);
        if (!show) return;
        const baseLabel = !this.settings.bgEnabled || this.background.overrideOff
            ? "Vaultscape: Off"
            : `${this.background.paused ? "Paused: " : ""}${styleDisplayName(this.background.activeStyle())}`;
        this.statusEl.setText(label ? `${baseLabel}, ${label}` : baseLabel);
    }

    /* The background can stop after some minutes without use. Use in any
     * Obsidian window starts it again. */
    watchDocument(doc: Document): void {
        if (this.watched.has(doc)) return;
        this.watched.add(doc);
        for (const n of USE_EVENTS) this.registerDomEvent(doc, n, (evt) => this.onUse(evt), { capture: true, passive: true });
    }

    private onUse(evt: Event): void {
        if (evt.type === "pointermove") {
            const pe = evt as PointerEvent, at = `${pe.screenX},${pe.screenY}`;
            if (at === this.pointerAt) return;
            this.pointerAt = at;
            if (this.settings.bgReact !== "off") this.background.setPointer(pe.clientX, pe.clientY);
        } else if (evt.type === "pointerdown") {
            const pe = evt as PointerEvent;
            if (this.settings.bgReact !== "off") this.background.triggerRipple(pe.clientX, pe.clientY);
        } else if (evt.type === "keydown") {
            if (this.settings.bgPulse) this.background.triggerPulse();
        }
        this.background.touch();
    }
}
