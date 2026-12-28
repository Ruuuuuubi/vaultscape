/* A button in the graph that moves it to the middle and makes all of it fit.
 * The graph view has no public functions for this. If a later version of
 * Obsidian changes the view, the button does nothing. */

import { setIcon, setTooltip, type View } from "obsidian";
import type VaultscapePlugin from "./main";

const TYPES = ["graph", "localgraph"];
const MARGIN = 1.15;      // free space round the nodes
const MAX_SCALE = 1.5;    // a graph of three notes does not fill the pane

interface GraphRenderer {
    nodes: { x: number; y: number }[];
    width: number;
    height: number;
    targetScale: number;
    setScale(v: number): void;
    setPan(x: number, y: number): void;
    changed(): void;
}

export class GraphButton {
    private readonly buttons = new Set<HTMLElement>();
    constructor(private readonly plugin: VaultscapePlugin) {}

    /* One button in each open graph, or none. */
    sync(): void {
        if (!this.plugin.settings.bgGraphButton) { this.remove(); return; }
        for (const b of this.buttons) if (!b.isConnected) this.buttons.delete(b);
        for (const type of TYPES) {
            for (const leaf of this.plugin.app.workspace.getLeavesOfType(type)) {
                const box = leaf.view.containerEl.querySelector<HTMLElement>(".graph-controls");
                if (!box || box.querySelector(".vaultscape-centre, .mod-center")) continue;
                const b = box.createDiv({ cls: "clickable-icon graph-controls-button vaultscape-centre" });
                setIcon(b, "crosshair");
                setTooltip(b, "Centre the graph");
                b.addEventListener("click", () => this.centre(leaf.view));
                this.buttons.add(b);
            }
        }
    }
    remove(): void {
        for (const b of this.buttons) b.remove();
        this.buttons.clear();
    }

    /* The graph that you use, or else the first open one. */
    command(checking: boolean): boolean {
        const { workspace } = this.plugin.app, open = TYPES.flatMap((t) => workspace.getLeavesOfType(t));
        const leaf = open.find((l) => l === workspace.getMostRecentLeaf()) ?? open[0];
        if (!leaf) return false;
        if (!checking) this.centre(leaf.view);
        return true;
    }

    private centre(view: View): void {
        const r = (view as View & { renderer?: GraphRenderer }).renderer, k = view.containerEl.win.devicePixelRatio || 1;
        if (!r?.nodes || typeof r.setScale !== "function" || typeof r.setPan !== "function") return;
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (const { x, y } of r.nodes) {
            if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
            x0 = Math.min(x0, x); x1 = Math.max(x1, x);
            y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        }
        if (x0 === Infinity || !(r.width > 0) || !(r.height > 0)) return;
        const fit = Math.min(r.width * k / Math.max(x1 - x0, 1), r.height * k / Math.max(y1 - y0, 1)) / MARGIN;
        const scale = Math.min(MAX_SCALE, Math.max(1 / 128, fit));
        r.setScale(scale);
        r.targetScale = scale;     // equal to the scale, so the view does not move back
        r.setPan(r.width / 2 * k - scale * (x0 + x1) / 2, r.height / 2 * k - scale * (y0 + y1) / 2);
        r.changed();
    }
}
