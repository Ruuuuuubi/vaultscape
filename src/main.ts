import { debounce, Plugin, TFile } from "obsidian";
import { Background } from "./renderer";
import { readSettings, renameStyle, type VaultscapeSettings } from "./settings";
import { VaultscapeSettingTab } from "./settings-tab";
import { ownStyle } from "./styles/own";

const USE_EVENTS = ["pointermove", "pointerdown", "keydown", "wheel", "touchmove"] as const;

export default class VaultscapePlugin extends Plugin {
    settings!: VaultscapeSettings;
    background!: Background;
    readonly saveSoon = debounce(() => { void this.saveSettings(); }, 250, true);
    private readonly watched = new WeakSet<Document>();
    private pointerAt = "";
    private unloaded = false;

    async onload(): Promise<void> {
        this.settings = readSettings(await this.loadData());
        this.background = new Background(this);
        const tab = new VaultscapeSettingTab(this.app, this);
        this.addSettingTab(tab);
        this.addCommand({ id: "random-style", name: "Change to a random style", callback: () => tab.random() });
        this.register(() => { this.unloaded = true; this.background.stop(); this.background.dropMedia(); });
        // When Obsidian starts, it loads the plugins before the layout. Until
        // the layout is ready, workspace.rootSplit is null.
        this.app.workspace.onLayoutReady(() => { if (!this.unloaded) this.begin(); });
    }

    private begin(): void {
        const { workspace } = this.app;
        this.background.start();
        this.watchDocument(workspace.rootSplit.doc);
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
        this.registerEvent(this.app.vault.on("modify", (file) => {
            if (this.settings.bgStyle !== ownStyle(file.path)) return;
            this.background.dropMedia();
            this.background.changed();
        }));
        // Read the colours after the change settles, and once more a second
        // later. Right at the event, a theme can still give the old colour.
        const read = () => { if (this.background.gl) this.background.readColours(); };
        const soon = debounce(read, 300, true), later = debounce(read, 1300, true);
        this.registerEvent(workspace.on("css-change", () => { soon(); later(); }));
        this.register(() => { soon.cancel(); later.cancel(); });
        this.registerEvent(workspace.on("window-open", (win) => this.watchDocument(win.doc)));
    }

    async saveSettings(): Promise<void> {
        await this.saveData(this.settings);
    }

    /* The background can stop after some minutes without use. Use in any
     * Obsidian window starts it again. */
    watchDocument(doc: Document): void {
        if (this.watched.has(doc)) return;
        this.watched.add(doc);
        for (const n of USE_EVENTS) this.registerDomEvent(doc, n, (evt) => this.onUse(evt), { capture: true, passive: true });
    }

    private onUse(evt: Event): void {
        // The browser also sends a pointer event when only the page below the
        // pointer moves. That is not use.
        if (evt.type === "pointermove") {
            const { screenX, screenY } = evt as PointerEvent, at = `${screenX},${screenY}`;
            if (at === this.pointerAt) return;
            this.pointerAt = at;
        }
        this.background.touch();
    }
}
