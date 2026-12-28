/* The focus timer as a button in the icon bar of Obsidian. A click starts it
 * or lets it wait. A right-click shows the rest. */

import { Menu, Platform, setIcon } from "obsidian";
import type VaultscapePlugin from "./main";

export class BarTimer {
    private el: HTMLElement | null = null;
    private time!: HTMLElement;
    constructor(private readonly plugin: VaultscapePlugin) {}

    get shown(): boolean { return !!this.el?.isConnected; }

    remove(): void {
        this.el?.remove();
        this.el = null;
    }

    sync(): void {
        const p = this.plugin, doc = p.app.workspace.rootSplit?.doc;
        const icons = !p.settings.bgFocusBar || Platform.isMobile ? null : doc?.querySelector<HTMLElement>(".workspace-ribbon.mod-left > .side-dock-actions, .workspace-ribbon.mod-primary > .side-dock-actions");
        if (!icons) { this.remove(); return; }
        if (!this.el?.isConnected) {
            this.remove();
            this.build(icons);
        }
        const el = this.el, f = p.focus.snapshot();
        if (!el) return;
        const mm = Math.floor(f.remainSec / 60), ss = String(f.remainSec % 60).padStart(2, "0");
        el.setCssProps({ "--vaultscape-turn": `${Math.round(f.progress * 100)}%` });
        el.toggleClass("is-on", f.phase !== "off");
        el.toggleClass("is-paused", f.phase !== "off" && !f.running);
        el.toggleClass("is-break", f.phase === "break");
        this.time.setText(f.phase === "off" ? "" : `${mm}:${ss}`);
        el.setAttribute("aria-label", f.phase === "off" ? `Focus timer: start ${p.settings.bgFocusMin} minutes`
            : `${f.phase === "break" ? "Break" : "Focus"}: click to ${f.running ? "pause" : "continue"}, right-click for more`);
    }

    private build(icons: HTMLElement): void {
        const p = this.plugin;
        const el = this.el = createDiv({ cls: "vaultscape-timer", attr: { role: "button", tabindex: "0", "data-tooltip-position": "top" } });
        setIcon(el.createDiv({ cls: "vaultscape-timer-ring" }).createSpan(), "timer");
        this.time = el.createSpan({ cls: "vaultscape-timer-time" });
        el.addEventListener("click", () => p.toggleFocus());
        el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); p.toggleFocus(); } });
        el.addEventListener("contextmenu", (e) => {
            e.preventDefault();
            const s = p.settings, on = p.focus.phase !== "off", menu = new Menu();
            if (on) menu.addItem((i) => i.setTitle("Stop").setIcon("square").onClick(() => p.stopFocus()));
            for (const min of [15, 25, 45, 60]) {
                menu.addItem((i) => i.setTitle(`Work for ${min} minutes`).setChecked(s.bgFocusMin === min).onClick(() => {
                    s.bgFocusMin = min;
                    p.saveSoon();
                    p.focus.start("focus");
                    p.background.changed();
                    p.updateStatusBar();
                }));
            }
            menu.addSeparator();
            menu.addItem((i) => i.setTitle("Remove from the bar").setIcon("x").onClick(() => { s.bgFocusBar = false; p.saveSoon(); p.updateStatusBar(); }));
            menu.showAtMouseEvent(e);
        });
        icons.after(el);
    }
}
