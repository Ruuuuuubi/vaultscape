/* The optional part that changes the colours of Obsidian itself. It works with
 * each theme, and best with the Vaultscape theme. While it is off, it changes
 * nothing. It only sets CSS variables and classes on the body, and no style
 * element. */

import { hexRgb, type Rgb } from "./colors";

export interface ThemeStudioConfig {
    enabled: boolean;          // opt-in live theme management from Vaultscape
    // Reading
    veilMode: "feather" | "card" | "pane" | "off";
    veilOpacity: number;       // 0..95 (%)
    veilBlur: number;          // 0..24 (px)
    sidebarDarken: number;     // 0..65 (%)
    sidebarOpacity: number;    // 40..100 (%)
    cardOpacity: number;       // 30..98 (%)
    glassBlur: number;         // 0..28 (px)
    contrast: "standard" | "high" | "max";
    // Colours
    exactAccent: string;       // "" = follow Obsidian accent verbatim, or exact "#rrggbb"
    darkSurface: string;       // slate, deep, carbon, nordic, espresso, forest, amethyst, custom
    lightSurface: string;      // alabaster, mist, parchment, custom
    customBgDark: string;      // exact hex when darkSurface === "custom"
    customBgLight: string;     // exact hex when lightSurface === "custom"
    headingPalette: string;    // see HEADING_PALETTES
    typeVoice: "clean" | "editorial" | "technical";
    borderStyle: "subtle" | "crisp" | "minimal" | "elevation" | "glow";
    // Cards and the icon bar
    cards: boolean;
    cardGap: number;           // 2..20 (px)
    cardRadius: number;        // 0..22 (px)
    ribbonStyle: "dock" | "bar" | "left";
    ribbonZoom: number;        // 90..160 (%)
    // Switches of the Vaultscape theme that are on, by class (see THEME_HELPERS).
    helpers: string[];
    calendarZoom: number;      // 80..160 (%)
    cardScene: boolean;        // a theme card also chooses its background
}

export const THEME_STUDIO_DEFAULTS: ThemeStudioConfig = {
    enabled: false,
    veilMode: "feather",
    veilOpacity: 42,
    veilBlur: 0,
    sidebarDarken: 22,
    sidebarOpacity: 88,
    cardOpacity: 76,
    glassBlur: 12,
    contrast: "standard",
    exactAccent: "",
    darkSurface: "slate",
    lightSurface: "alabaster",
    customBgDark: "#27282d",
    customBgLight: "#f8f7f3",
    headingPalette: "classic",
    typeVoice: "clean",
    borderStyle: "subtle",
    cards: true,
    cardGap: 8,
    cardRadius: 12,
    ribbonStyle: "dock",
    ribbonZoom: 115,
    helpers: [],
    calendarZoom: 100,
    cardScene: false,
};

/* Small switches of the Vaultscape theme: the class, the name and what it does. */
export const THEME_HELPERS: [string, string, string][] = [
    ["vs-side-buttons-bottom", "Side panel buttons at the bottom", "The right one goes to the lower right corner."],
    ["vs-one-title", "One title in a note", "Hides the file name above a heading 1."],
    ["vs-title-high", "Less space above the title", "On a computer."],
    ["vs-props-small", "Small properties", "More of them fit, also in the side panel."],
    ["vs-lists-narrow", "Less space beside file lists", "Also in Notebook Navigator."],
    ["vs-graph-buttons-hover", "Hide the buttons of the graph", "They show when the mouse is there."],
    ["vs-size-labels", "Show sizes while you change them", "For side panels, panes and text."],
    ["vs-calendar-small", "Small calendar", "For the Calendar plugin."],
    ["vs-phone-panel-wide", "Side panel as wide as the phone", ""],
];

export const VEIL_MODES: Record<ThemeStudioConfig["veilMode"], string> = {
    feather: "Soft edges",
    card: "A card",
    pane: "The whole note",
    off: "Off",
};

export const CONTRAST_MODES: Record<ThemeStudioConfig["contrast"], string> = {
    standard: "Normal",
    high: "Brighter",
    max: "Brightest",
};

export const DARK_SURFACES: Record<string, { label: string; bg: string; voidBg: string; text: string }> = {
    slate: { label: "Slate", bg: "#27282d", voidBg: "#15161a", text: "#d3ded9" },
    deep: { label: "Dark slate", bg: "#1b1d23", voidBg: "#101216", text: "#d3ded9" },
    graphite: { label: "Graphite", bg: "#141518", voidBg: "#0b0c0e", text: "#e3e6ea" },
    carbon: { label: "Carbon", bg: "#0f1115", voidBg: "#07080a", text: "#d3ded9" },
    oled: { label: "Black", bg: "#050608", voidBg: "#000000", text: "#e2e9e6" },
    nordic: { label: "Night blue", bg: "#161e29", voidBg: "#0d131b", text: "#d8e4ec" },
    espresso: { label: "Coffee", bg: "#211b17", voidBg: "#14100d", text: "#e6dfd6" },
    forest: { label: "Pine green", bg: "#15211d", voidBg: "#0c1411", text: "#dce8e2" },
    amethyst: { label: "Plum", bg: "#1b1826", voidBg: "#100e18", text: "#e0deeb" },
    green: { label: "Green black", bg: "#1b221f", voidBg: "#222825", text: "#dde5e1" },
    ink: { label: "Warm black", bg: "#171412", voidBg: "#0e0c0b", text: "#ddd6cb" },
    indigo: { label: "Indigo", bg: "#1a1c2a", voidBg: "#10111b", text: "#dcdcea" },
    moss: { label: "Moss", bg: "#232a27", voidBg: "#161b19", text: "#d8e0d9" },
    custom: { label: "Your own", bg: "#27282d", voidBg: "#15161a", text: "#d3ded9" },
};

export const LIGHT_SURFACES: Record<string, { label: string; bg: string; voidBg: string; text: string }> = {
    alabaster: { label: "Paper", bg: "#f8f7f3", voidBg: "#e6e5df", text: "#222629" },
    mist: { label: "Cool white", bg: "#f3f6fa", voidBg: "#e1e8f0", text: "#222629" },
    parchment: { label: "Warm paper", bg: "#f5efe2", voidBg: "#e4ddd0", text: "#261f18" },
    custom: { label: "Your own", bg: "#f8f7f3", voidBg: "#e6e5df", text: "#222629" },
};

export const HEADING_PALETTES: Record<string, { label: string; h2Dark: string; h2Light: string }> = {
    classic: { label: "Gold and blue", h2Dark: "#F2C57C", h2Light: "#9A6318" },
    sand: { label: "Gold and sand", h2Dark: "#F2C57C", h2Light: "#9A6318" },
    nordic: { label: "Ice blue", h2Dark: "#82cfff", h2Light: "#195f8c" },
    hearth: { label: "Warm", h2Dark: "#f2be78", h2Light: "#9c5210" },
    emerald: { label: "Green", h2Dark: "#52d1a8", h2Light: "#157a59" },
    mono: { label: "No colour", h2Dark: "#d7dde0", h2Light: "#262c33" },
};

export const TYPE_VOICES: Record<ThemeStudioConfig["typeVoice"], string> = {
    clean: "Normal",
    editorial: "Headings as in a book",
    technical: "Technical",
};

export const BORDER_STYLES: Record<ThemeStudioConfig["borderStyle"], string> = {
    subtle: "Thin",
    crisp: "Clear",
    minimal: "Almost none",
    elevation: "Only a shadow",
    glow: "A light edge",
};

export const EXACT_ACCENT_SWATCHES: Record<string, string> = {
    Emerald: "#31b991",
    "Dark green": "#16795a",
    Ice: "#5ea6db",
    Amber: "#e6b566",
    Ember: "#e0703c",
    Violet: "#9a86e0",
};

export const RIBBON_STYLES: Record<ThemeStudioConfig["ribbonStyle"], string> = {
    dock: "Bottom, in a box",
    bar: "Bottom, no box",
    left: "At the left",
};

/* One click for how solid the page is. */
export const READABILITY_PRESETS: Record<string, Partial<ThemeStudioConfig>> = {
    "Easy to read": { veilMode: "feather", veilOpacity: 62, veilBlur: 4, sidebarDarken: 34, sidebarOpacity: 94, cardOpacity: 88, glassBlur: 14, contrast: "high" },
    "Balanced": { veilMode: "feather", veilOpacity: 42, veilBlur: 0, sidebarDarken: 22, sidebarOpacity: 88, cardOpacity: 76, glassBlur: 12, contrast: "standard" },
    "Text on a card": { veilMode: "card", veilOpacity: 72, veilBlur: 10, sidebarDarken: 28, sidebarOpacity: 90, cardOpacity: 84, glassBlur: 14, contrast: "high" },
    "Much picture": { veilMode: "feather", veilOpacity: 22, veilBlur: 0, sidebarDarken: 14, sidebarOpacity: 74, cardOpacity: 58, glassBlur: 8, contrast: "standard" },
    "Strongest text": { veilMode: "pane", veilOpacity: 78, veilBlur: 0, sidebarDarken: 42, sidebarOpacity: 98, cardOpacity: 95, glassBlur: 0, contrast: "max" },
};

/* A whole theme in one click. A card sets only the values that it names. */
export interface ThemeCard {
    name: string;
    about: string;
    light: boolean;
    scene: string;             // the background that fits
    set: Partial<ThemeStudioConfig>;
}
const card = (name: string, about: string, light: boolean, scene: string, set: Partial<ThemeStudioConfig>): ThemeCard => ({
    name, about, light, scene,
    set: {
        veilMode: "feather", veilOpacity: 50, veilBlur: 6, sidebarDarken: 26, sidebarOpacity: 92, cardOpacity: 84, glassBlur: 12, contrast: "standard",
        headingPalette: "classic", typeVoice: "clean", borderStyle: "subtle", cards: true, cardGap: 8, cardRadius: 12, ribbonStyle: "dock", ribbonZoom: 115, ...set,
    },
});
export const THEME_CARDS: ThemeCard[] = [
    card("Slate", "Blue-grey and green", false, "lofoten", { darkSurface: "slate", exactAccent: "#31b991" }),
    card("Green night", "Light edges, large icons", false, "aurora", { darkSurface: "green", exactAccent: "#31b991", headingPalette: "sand", borderStyle: "glow", veilOpacity: 42, veilBlur: 0, sidebarDarken: 3, sidebarOpacity: 94, cardRadius: 6, ribbonStyle: "bar", ribbonZoom: 150 }),
    card("Frosted", "Text on a glass card", false, "auroracabin", { darkSurface: "deep", exactAccent: "#31b991", veilMode: "card", veilOpacity: 70, veilBlur: 12, contrast: "high", cardRadius: 14, cardGap: 9 }),
    card("Graphite", "Neutral with a cool blue", false, "silkribbon", { darkSurface: "graphite", exactAccent: "#6e8efb", headingPalette: "mono", contrast: "high", cardRadius: 10, cardGap: 7 }),
    card("Warm ink", "Titles as in a book", false, "sumie", { darkSurface: "ink", exactAccent: "#4fb0a2", headingPalette: "hearth", typeVoice: "editorial", borderStyle: "minimal", sidebarDarken: 20, cardRadius: 10 }),
    card("Indigo", "Blue ink and gold", false, "trainwindow", { darkSurface: "indigo", exactAccent: "#8aa2e0", typeVoice: "editorial" }),
    card("Moss", "Soft green, no lines", false, "bamboogrove", { darkSurface: "moss", exactAccent: "#8cc29a", headingPalette: "emerald", borderStyle: "elevation", veilOpacity: 56, cardRadius: 14, cardGap: 9 }),
    card("Dusk", "Plum and lilac", false, "sakura", { darkSurface: "amethyst", exactAccent: "#bda2e6", headingPalette: "hearth", cardRadius: 14 }),
    card("Fjord", "Night blue and ice", false, "fjord", { darkSurface: "nordic", exactAccent: "#6cc4e8", headingPalette: "nordic", borderStyle: "crisp", contrast: "high", sidebarDarken: 30, cardRadius: 10 }),
    card("Workshop", "Sharp corners, orange", false, "cadtorus", { darkSurface: "graphite", exactAccent: "#e8632f", headingPalette: "mono", typeVoice: "technical", borderStyle: "crisp", veilMode: "pane", veilOpacity: 60, veilBlur: 4, sidebarOpacity: 96, cardOpacity: 92, contrast: "high", cardRadius: 4, cardGap: 6, ribbonStyle: "bar" }),
    card("Black", "For an OLED screen", false, "hole", { darkSurface: "oled", exactAccent: "#31b991", headingPalette: "nordic", borderStyle: "minimal", veilOpacity: 42, sidebarDarken: 15, sidebarOpacity: 86, cardOpacity: 74, contrast: "max", cardRadius: 14, cardGap: 10 }),
    card("Paper", "White and green", true, "zengarden", { lightSurface: "alabaster", exactAccent: "#16795a", veilOpacity: 60, sidebarOpacity: 96, cardOpacity: 94 }),
    card("Cool paper", "Cool white and blue", true, "midnightsun", { lightSurface: "mist", exactAccent: "#2a6fa8", headingPalette: "nordic", borderStyle: "elevation", veilOpacity: 60, sidebarDarken: 18, sidebarOpacity: 96, cardOpacity: 92, cardRadius: 10 }),
    card("Warm paper", "Titles as in a book", true, "sumie", { lightSurface: "parchment", exactAccent: "#9e4722", headingPalette: "hearth", typeVoice: "editorial", borderStyle: "minimal", veilOpacity: 60, sidebarOpacity: 98, cardOpacity: 94, contrast: "high" }),
];
export function isCard(cfg: ThemeStudioConfig, c: ThemeCard): boolean {
    return cfg.enabled && Object.entries(c.set).every(([k, v]) => cfg[k as keyof ThemeStudioConfig] === v);
}

/* Validates a 6-digit hex colour string (#rrggbb). */
export function cleanHex(raw: string): string {
    const m = raw.trim().match(/^#?([0-9a-fA-F]{6})$/);
    return m ? `#${m[1].toLowerCase()}` : "";
}

/* WCAG 2.1 relative luminance & exact contrast ratio (1.0 .. 21.0). */
function channelLin(v: number): number {
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}
export function relativeLuminance([r, g, b]: Rgb): number {
    return 0.2126 * channelLin(r) + 0.7152 * channelLin(g) + 0.0722 * channelLin(b);
}
export function wcagContrast(a: Rgb, b: Rgb): number {
    const la = relativeLuminance(a), lb = relativeLuminance(b);
    const hi = Math.max(la, lb), lo = Math.min(la, lb);
    return (hi + 0.05) / (lo + 0.05);
}

/* Picks dark or white text on a solid accent button for guaranteed WCAG legibility. */
export function bestButtonText(accentHex: string): "#0c1411" | "#ffffff" {
    const rgb = hexRgb(accentHex);
    const cDark = wcagContrast(rgb, hexRgb("#0c1411"));
    const cWhite = wcagContrast(rgb, [1, 1, 1]);
    return cWhite >= cDark ? "#ffffff" : "#0c1411";
}

export function detectVaultscapeTheme(doc: Document): boolean {
    return doc.defaultView?.getComputedStyle(doc.body).getPropertyValue("--vs-theme-active").trim() === "1";
}

export function effectiveBgHex(cfg: ThemeStudioConfig, isLight: boolean): string {
    if (isLight) {
        return cfg.lightSurface === "custom" ? (cleanHex(cfg.customBgLight) || "#f8f7f3") : (LIGHT_SURFACES[cfg.lightSurface]?.bg ?? "#f8f7f3");
    }
    return cfg.darkSurface === "custom" ? (cleanHex(cfg.customBgDark) || "#27282d") : (DARK_SURFACES[cfg.darkSurface]?.bg ?? "#27282d");
}

export function effectiveTextHex(cfg: ThemeStudioConfig, isLight: boolean): string {
    if (isLight) {
        if (cfg.contrast === "max") return "#06080a";
        if (cfg.contrast === "high") return "#131619";
        return LIGHT_SURFACES[cfg.lightSurface]?.text ?? "#222629";
    }
    if (cfg.contrast === "max") return "#f7fbf9";
    if (cfg.contrast === "high") return "#e8f0ed";
    return DARK_SURFACES[cfg.darkSurface]?.text ?? "#d3ded9";
}

export function effectiveH2Hex(cfg: ThemeStudioConfig, isLight: boolean): string {
    const p = HEADING_PALETTES[cfg.headingPalette] ?? HEADING_PALETTES.classic;
    return isLight ? p.h2Light : p.h2Dark;
}

const MANAGED_CLASSES = [
    "vs-veil-feather", "vs-veil-card", "vs-veil-pane", "vs-veil-off",
    "vs-contrast-standard", "vs-contrast-high", "vs-contrast-max",
    "vs-surface-slate", "vs-surface-deep", "vs-surface-graphite", "vs-surface-carbon", "vs-surface-oled",
    "vs-surface-nordic", "vs-surface-espresso", "vs-surface-forest", "vs-surface-amethyst", "vs-surface-green", "vs-surface-ink", "vs-surface-indigo", "vs-surface-moss", "vs-surface-custom",
    "vs-light-alabaster", "vs-light-mist", "vs-light-parchment", "vs-light-custom",
    "vs-headings-classic", "vs-headings-sand", "vs-headings-nordic", "vs-headings-hearth", "vs-headings-emerald", "vs-headings-mono",
    "vs-type-clean", "vs-type-editorial", "vs-type-technical",
    "vs-border-subtle", "vs-border-crisp", "vs-border-minimal", "vs-border-elevation", "vs-border-glow",
    "vs-ribbon-dock", "vs-ribbon-bar", "vs-ribbon-left",
    "vs-cards-off", "vs-use-custom-accent", "vs-accent-text-white", "vs-studio-fallback",
    ...THEME_HELPERS.map(([cls]) => cls),
];

const MANAGED_PROPS = [
    "--vs-veil-opacity", "--vs-veil-blur", "--vs-sidebar-darken", "--vs-sidebar-opacity",
    "--vs-card-opacity", "--vs-glass-blur", "--vs-card-gap", "--vs-card-radius", "--vs-ribbon-zoom", "--vs-calendar-zoom",
    "--vs-custom-accent", "--vs-accent", "--interactive-accent", "--color-accent", "--text-accent",
    "--tag-color", "--text-on-accent",
    "--vs-custom-bg", "--vs-bg-base", "--vs-void-base", "--vs-text-base",
    "--vs-studio-veil-bg", "--vs-studio-sidebar-bg", "--vs-studio-text", "--vs-studio-bg",
];

/* The same colours as a CSS snippet, for use without this plugin. */
export function buildStandaloneSnippet(cfg: ThemeStudioConfig, configDir = "your-vault-config"): string {
    const exact = cleanHex(cfg.exactAccent);
    const darkBg = effectiveBgHex(cfg, false);
    const lightBg = effectiveBgHex(cfg, true);
    const darkText = effectiveTextHex(cfg, false);
    const lightText = effectiveTextHex(cfg, true);
    const h2Dark = effectiveH2Hex(cfg, false);
    const h2Light = effectiveH2Hex(cfg, true);
    const lines: string[] = [
        `/* Save as ${configDir}/snippets/vaultscape-theme-studio.css and enable in Settings -> Appearance -> CSS snippets */`,
        "/* It also works without the Vaultscape plugin. */",
        "body.theme-dark, body.theme-light {",
        `  --vs-veil-opacity: ${(cfg.veilOpacity / 100).toFixed(2)};`,
        `  --vs-veil-blur: ${cfg.veilBlur}px;`,
        `  --vs-sidebar-darken: ${cfg.sidebarDarken}%;`,
        `  --vs-sidebar-opacity: ${(cfg.sidebarOpacity / 100).toFixed(2)};`,
        `  --vs-card-opacity: ${(cfg.cardOpacity / 100).toFixed(2)};`,
        `  --vs-glass-blur: ${cfg.glassBlur}px;`,
        `  --vs-card-gap: ${cfg.cardGap}px;`,
        `  --vs-card-radius: ${cfg.cardRadius}px;`,
        `  --vs-ribbon-zoom: ${(cfg.ribbonZoom / 100).toFixed(2)};`,
    ];
    if (exact) {
        const btnInk = bestButtonText(exact);
        lines.push(`  --vs-custom-accent: ${exact};`);
        lines.push(`  --vs-accent: ${exact};`);
        lines.push(`  --interactive-accent: ${exact};`);
        lines.push(`  --color-accent: ${exact};`);
        lines.push(`  --text-accent: ${exact};`);
        lines.push(`  --tag-color: ${exact};`);
        lines.push(`  --text-on-accent: ${btnInk};`);
    }
    lines.push("}");
    lines.push(`body.theme-dark { --vs-bg-base: ${darkBg}; --text-normal: ${darkText}; --vs-h2-color: ${h2Dark}; }`);
    lines.push(`body.theme-light { --vs-bg-base: ${lightBg}; --text-normal: ${lightText}; --vs-h2-color: ${h2Light}; }`);
    return lines.join("\n");
}

/* Documents that carry the choices of the Theme tab. The Style Settings plugin
 * uses the same class names, so without a mark here its choices stay. */
const applied = new WeakSet<Document>();

/* Applies or cleanly removes Theme Studio live custom properties & classes on an
 * Obsidian document. Never injects a `<style>` element. */
export function applyThemeStudio(doc: Document, cfg: ThemeStudioConfig): void {
    const body = doc.body;
    if (!cfg.enabled) {
        clearThemeStudio(doc);
        return;
    }
    body.classList.remove(...MANAGED_CLASSES);
    for (const prop of MANAGED_PROPS) body.style.removeProperty(prop);
    applied.add(doc);

    const hasTheme = detectVaultscapeTheme(doc);
    const isLight = body.classList.contains("theme-light");
    const exact = cleanHex(cfg.exactAccent);

    body.classList.add(
        `vs-veil-${cfg.veilMode}`,
        `vs-contrast-${cfg.contrast}`,
        `vs-surface-${cfg.darkSurface}`,
        `vs-light-${cfg.lightSurface}`,
        `vs-headings-${cfg.headingPalette}`,
        `vs-type-${cfg.typeVoice}`,
        `vs-border-${cfg.borderStyle}`,
        `vs-ribbon-${cfg.ribbonStyle}`,
    );
    if (!hasTheme) body.classList.add("vs-studio-fallback");
    if (!cfg.cards) body.classList.add("vs-cards-off");
    body.classList.add(...cfg.helpers);

    const props: Record<string, string> = {
        "--vs-veil-opacity": (cfg.veilOpacity / 100).toFixed(2),
        "--vs-veil-blur": `${cfg.veilBlur}px`,
        "--vs-sidebar-darken": `${cfg.sidebarDarken}%`,
        "--vs-sidebar-opacity": (cfg.sidebarOpacity / 100).toFixed(2),
        "--vs-card-opacity": (cfg.cardOpacity / 100).toFixed(2),
        "--vs-glass-blur": `${cfg.glassBlur}px`,
        "--vs-card-gap": `${cfg.cardGap}px`,
        "--vs-card-radius": `${cfg.cardRadius}px`,
        "--vs-ribbon-zoom": (cfg.ribbonZoom / 100).toFixed(2),
        "--vs-calendar-zoom": (cfg.calendarZoom / 100).toFixed(2),
    };

    if (exact) {
        const btnInk = bestButtonText(exact);
        body.classList.add("vs-use-custom-accent");
        if (btnInk === "#ffffff") body.classList.add("vs-accent-text-white");
        props["--vs-custom-accent"] = exact;
        props["--vs-accent"] = exact;
        props["--interactive-accent"] = exact;
        props["--color-accent"] = exact;
        props["--text-accent"] = exact;
        props["--tag-color"] = exact;
        props["--text-on-accent"] = btnInk;
    }

    if (!isLight && cfg.darkSurface === "custom") {
        const bg = cleanHex(cfg.customBgDark) || "#27282d";
        props["--vs-custom-bg"] = bg;
        props["--vs-bg-base"] = bg;
        props["--vs-void-base"] = `color-mix(in srgb, ${bg}, black 42%)`;
    } else if (isLight && cfg.lightSurface === "custom") {
        const bg = cleanHex(cfg.customBgLight) || "#f8f7f3";
        props["--vs-custom-bg"] = bg;
        props["--vs-bg-base"] = bg;
        props["--vs-void-base"] = `color-mix(in srgb, ${bg}, black 7%)`;
    } else if (hasTheme) {
        // An older copy of the theme does not know each page colour, so the values go with the class.
        const page = isLight ? LIGHT_SURFACES[cfg.lightSurface] : DARK_SURFACES[cfg.darkSurface];
        props["--vs-bg-base"] = page.bg;
        props["--vs-void-base"] = page.voidBg;
        props["--vs-text-base"] = page.text;
    }

    if (!hasTheme) {
        const bg = effectiveBgHex(cfg, isLight);
        const text = effectiveTextHex(cfg, isLight);
        props["--vs-studio-text"] = text;
        props["--vs-studio-bg"] = bg;
        props["--vs-studio-sidebar-bg"] = isLight
            ? `color-mix(in srgb, ${bg}, black ${Math.round(cfg.sidebarDarken * 0.25)}%)`
            : `color-mix(in srgb, ${bg}, black ${cfg.sidebarDarken}%)`;
        props["--vs-studio-veil-bg"] = isLight
            ? `color-mix(in srgb, ${bg} ${cfg.veilOpacity}%, transparent)`
            : `color-mix(in srgb, color-mix(in srgb, ${bg}, black 24%) ${cfg.veilOpacity}%, transparent)`;
    }

    body.setCssProps(props);
}

/* Returns true if there was something to remove. */
export function clearThemeStudio(doc: Document): boolean {
    if (!applied.delete(doc)) return false;
    doc.body.classList.remove(...MANAGED_CLASSES);
    for (const prop of MANAGED_PROPS) doc.body.style.removeProperty(prop);
    return true;
}

export function readThemeStudio(raw: unknown): ThemeStudioConfig {
    const t = { ...THEME_STUDIO_DEFAULTS, ...((raw ?? {}) as Partial<ThemeStudioConfig>) };
    // A choice that this version does not have.
    if (!(t.darkSurface in DARK_SURFACES)) t.darkSurface = THEME_STUDIO_DEFAULTS.darkSurface;
    if (!(t.lightSurface in LIGHT_SURFACES)) t.lightSurface = THEME_STUDIO_DEFAULTS.lightSurface;
    // Always a new list, so that a change never reaches the default values.
    t.helpers = THEME_HELPERS.map(([cls]) => cls).filter((cls) => Array.isArray(t.helpers) && t.helpers.includes(cls));
    if (!(t.borderStyle in BORDER_STYLES)) t.borderStyle = THEME_STUDIO_DEFAULTS.borderStyle;
    if (!(t.headingPalette in HEADING_PALETTES)) t.headingPalette = THEME_STUDIO_DEFAULTS.headingPalette;
    return t;
}
