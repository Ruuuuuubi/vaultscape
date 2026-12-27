import { type App, FuzzySuggestModal, type FuzzyMatch, setIcon } from "obsidian";
import type VaultscapePlugin from "./main";
import { listMedia } from "./media";
import { switchStyle } from "./settings";
import { STYLE_ABOUT, STYLE_GROUPS, STYLES } from "./styles/catalogue";
import { isOwn, ownStyle, pathOf } from "./styles/own";

export interface StyleItem {
    id: string;
    name: string;
    group: string;
    about: string;
    fav: boolean;
}

/* Fuzzy quick switcher for all built-in styles and user pictures/videos,
 * with live instant preview as you move through the list. */
export class VaultscapePickerModal extends FuzzySuggestModal<StyleItem> {
    private readonly initialStyle: string;
    private committed = false;
    private lastPreviewed: string;

    constructor(app: App, private readonly plugin: VaultscapePlugin) {
        super(app);
        this.initialStyle = plugin.settings.bgStyle;
        this.lastPreviewed = this.initialStyle;
        this.setPlaceholder(`Search ${Object.keys(STYLES).length} styles and your pictures`);
        this.setInstructions([
            { command: "↑↓", purpose: "look at it" },
            { command: "↵", purpose: "use it" },
            { command: "esc", purpose: "keep the old one" },
        ]);
        this.modalEl.addClass("vaultscape-picker");
    }

    getItems(): StyleItem[] {
        const favs = new Set(this.plugin.settings.bgFavorites);
        const items: StyleItem[] = [];
        for (const [group, ids] of Object.entries(STYLE_GROUPS)) {
            for (const id of ids) {
                items.push({
                    id,
                    name: STYLES[id] ?? id,
                    group,
                    about: STYLE_ABOUT[id] ?? "",
                    fav: favs.has(id),
                });
            }
        }
        for (const file of listMedia(this.app, this.plugin.settings.bgFolder)) {
            const id = ownStyle(file.path);
            items.push({
                id,
                name: file.basename,
                group: "My pictures",
                about: file.path,
                fav: favs.has(id),
            });
        }
        // Put favorites first so starred styles appear immediately.
        items.sort((a, b) => Number(b.fav) - Number(a.fav));
        return items;
    }

    getItemText(item: StyleItem): string {
        return `${item.name} ${item.group} ${item.about} ${item.fav ? "favourite" : ""}`;
    }

    renderSuggestion(match: FuzzyMatch<StyleItem>, el: HTMLElement): void {
        const item = match.item;
        el.addClass("vaultscape-pick-row");
        const top = el.createDiv({ cls: "vaultscape-pick-top" });
        const title = top.createSpan({ cls: "vaultscape-pick-name", text: item.name });
        if (item.id === this.initialStyle) title.addClass("is-current");
        const meta = top.createDiv({ cls: "vaultscape-pick-meta" });
        if (item.fav) {
            const star = meta.createSpan({ cls: "vaultscape-pick-star" });
            setIcon(star, "star");
        }
        meta.createSpan({ cls: "vaultscape-pick-group", text: item.group });
        if (item.about) el.createDiv({ cls: "vaultscape-pick-desc", text: item.about });
    }

    onOpen(): void {
        void super.onOpen();
        const previewActive = () => {
            const chosen = this.resultContainerEl.querySelector<HTMLElement>(".suggestion-item.is-selected");
            if (!chosen) return;
            const idx = Array.from(this.resultContainerEl.children).indexOf(chosen);
            const list = this.getSuggestions(this.inputEl.value);
            const item = list[idx]?.item;
            if (!item || item.id === this.lastPreviewed) return;
            this.lastPreviewed = item.id;
            this.plugin.previewStyleLive(item.id);
        };
        this.inputEl.addEventListener("keyup", previewActive);
        this.resultContainerEl.addEventListener("mousemove", previewActive);
    }

    onChooseItem(item: StyleItem): void {
        this.committed = true;
        this.plugin.applyStyle(item.id, true);
    }

    onClose(): void {
        super.onClose();
        if (!this.committed && this.lastPreviewed !== this.initialStyle) {
            switchStyle(this.plugin.settings, this.initialStyle);
            this.plugin.background.start(true);
            this.plugin.updateStatusBar();
        }
    }
}

export function styleDisplayName(style: string): string {
    if (isOwn(style)) return pathOf(style).split("/").pop()?.replace(/\.[^.]+$/, "") ?? "Picture";
    return STYLES[style] ?? style;
}
