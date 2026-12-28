import { CIRCADIAN_DEFAULTS, type CircadianSlot } from "./colors";
import { kindOf } from "./styles/own";
import { rowsOf } from "./styles/params";
import { type OwnTheme, readOwnTheme, readThemeStudio, THEME_STUDIO_DEFAULTS, type ThemeStudioConfig } from "./theme-studio";

/* The values that each style keeps for itself. */
export interface StyleValues {
    bgDot: number;       // size of one dot, in screen pixels
    bgBright: number;    // brightness, percent
    bgGreen: number;     // how much of the accent colour, percent
    bgSpeed: number;     // the base speed of the style, 0 = still
    bgDensity: number;   // the base zoom of the older styles, percent
    bgPeak: number;      // the share of the light that gets the accent, percent
    bgTint: string;      // a colour for this style only, "" = the accent colour
}

/* The values of Topographic. */
export interface TopoValues {
    topoLevels: number;  // contour levels over the full height
    topoDetail: number;  // small bends and small rings in the lines, percent
    topoWarp: number;    // how much the ridges twist, percent
    topoRelief: number;  // strength of the 3D shading, percent
    topoLight: number;   // where the light comes from, degrees, 0 = top, 270 = left
    topoLines: number;   // line brightness, percent
}

/* Automatic style rule for a folder or tag. */
export interface SceneRule {
    kind: "folder" | "tag";
    match: string;
    style: string;
}

/* The values that all styles share. */
export interface SharedValues {
    bgEnabled: boolean;
    bgStyle: string;        // see STYLES
    bgDim: number;          // calms the middle of the pane behind the text, percent
    bgSide: number;         // how strong it is over the side panels, 0 = off, percent
    bgPhoneMotion: boolean;
    bgAlways: boolean;      // true: also move while another window is in front
    bgDither: boolean;      // draw each style in dots
    bgDitherMode: string;   // the dot pattern, see DITHER_MODES
    bgContrast: boolean;    // legacy toggle kept synced with bgHarmony !== "off"
    bgHarmony: string;      // colour harmony mode: off, complement, analogous, split, triadic, aurora, custom
    bgTint2: string;        // custom second colour for harmony === "custom"
    bgGrain: number;        // subtle film grain, 0..100
    bgReact: string;        // pointer reaction: off, glow, parallax, both
    bgReactStrength: number;// strength of pointer reaction, 0..100
    bgAtmos: string;        // universal living atmosphere overlay: off, fireflies, rain, snow, stars, sunbeams, scanlines, bloom
    bgAtmosStrength: number;// atmosphere overlay strength, 0..100
    bgBlendStyle: string;   // optional second style composited over the base scene ("" = off)
    bgBlendMode: string;    // CSS mix-blend-mode for Dual-Shader Scene Composer
    bgBlendMix: number;     // blend layer opacity, 0..100
    bgAstroSync: boolean;   // zero-network local solar/lunar sky sync
    bgAstroLat: number;     // latitude for astronomical sky sync (-89..89)
    bgAstroLon: number;     // longitude for astronomical sky sync (-180..180)
    bgAstroTint: boolean;   // subtly shift accent toward real twilight/golden-hour hue
    bgFocusMin: number;     // Focus / Pomodoro work block minutes
    bgBreakMin: number;     // Focus / Pomodoro break minutes
    bgFocusStyle: string;   // ring, shift, both
    bgPulse: boolean;       // gentle ambient typing-flow glow pulse while writing
    bgCircadian: boolean;   // automatically match scene to time of day
    bgFade: boolean;        // smooth cross-fade when switching styles
    bgFrontmatter: boolean; // honour `vaultscape:` frontmatter property on the active note
    bgRotate: number;       // auto-rotate interval in minutes (0 = off)
    bgRotateFrom: string;   // pool for auto-rotate: favorites, group, all, own
    bgStatusBar: boolean;   // show compact style switcher pill in status bar
    bgFocusBar: boolean;    // the focus timer in the icon bar
    bgGraphButton: boolean; // a button that centres the graph
    bgRibW: number;         // Fluted glass: the width of one glass rib, screen pixels
    bgSpeedAll: number;     // percent of each style's own speed
    bgZoom: number;         // percent of each style's own zoom, only the older styles
    bgPower: string;        // power saving: "off", "battery" (only on battery) or "on"
    bgIdle: number;         // minutes without use of Obsidian until the picture stands still, 0 = never
    bgVis: number;          // visibility of every style: 0 is the plain page, above 100 is brighter than normal
    bgFps: number;          // pictures per second
    bgDark: number;         // makes the whole picture darker, percent
    bgDarkText: number;     // darker behind the text, percent
    bgTextW: number;        // the width of the part behind the text, percent of the text column
    bgEdge: number;         // darker to the sides and corners of the page, percent
    bgSideDark: number;     // darker side panels, percent
    bgFolder: string;       // the vault folder with your own pictures and videos
}

/* A look that you saved: the sliders p and the other values k. */
export interface OwnLook {
    name: string;
    p: number[];
    k: Partial<VaultscapeSettings>;
}

/* The active style keeps its values in the flat keys. The values of the other
 * styles wait in bgSaved. A change of style stores the old set and loads the
 * new one. */
export interface VaultscapeSettings extends StyleValues, TopoValues, SharedValues {
    bgSaved: Record<string, Partial<StyleValues>>;
    bgParams: Record<string, (number | null)[]>;   // the own sliders of each style
    bgLooks: Record<string, OwnLook[]>;
    bgFavorites: string[];
    bgRules: SceneRule[];
    bgCircadianSlots: Record<CircadianSlot, string>;
    bgTheme: ThemeStudioConfig;
    bgThemes: OwnTheme[];   // your own themes
}

type KeysOf<T> = { [K in keyof VaultscapeSettings]: VaultscapeSettings[K] extends T ? K : never }[keyof VaultscapeSettings];
export type NumberKey = KeysOf<number>;
export type ToggleKey = KeysOf<boolean>;

/* The style that a new user sees first. */
const FIRST_STYLE = "hole";

/* The longest time of "Pause when you are away", in minutes. */
export const MAX_IDLE = 5;

export const DEFAULTS: VaultscapeSettings = {
    bgEnabled: true,
    bgStyle: "dither",
    bgDot: 3,
    bgBright: 50,
    bgGreen: 35,
    bgSpeed: 20,
    bgDensity: 200,
    bgPeak: 14,
    bgTint: "",
    bgDim: 40,
    bgSide: 70,
    bgPhoneMotion: true,
    bgAlways: true,
    bgDither: false,
    bgDitherMode: "bayer4",
    bgContrast: false,
    bgHarmony: "off",
    bgTint2: "#e6b566",
    bgGrain: 0,
    bgReact: "off",
    bgReactStrength: 45,
    bgAtmos: "off",
    bgAtmosStrength: 55,
    bgBlendStyle: "",
    bgBlendMode: "screen",
    bgBlendMix: 45,
    bgAstroSync: false,
    bgAstroLat: 51.51,
    bgAstroLon: -0.13,
    bgAstroTint: true,
    bgFocusMin: 25,
    bgBreakMin: 5,
    bgFocusStyle: "both",
    bgPulse: false,
    bgCircadian: false,
    bgFade: true,
    bgFrontmatter: true,
    bgRotate: 0,
    bgRotateFrom: "favorites",
    bgStatusBar: false,
    bgFocusBar: false,
    bgGraphButton: true,
    bgRibW: 28,
    bgSpeedAll: 100,
    bgZoom: 100,
    bgPower: "battery",
    bgIdle: 0,
    bgVis: 100,
    bgFps: 30,
    bgDark: 0,
    bgDarkText: 0,
    bgTextW: 100,
    bgEdge: 0,
    bgSideDark: 0,
    bgFolder: "Backgrounds",
    topoLevels: 45,
    topoDetail: 20,
    topoWarp: 30,
    topoRelief: 50,
    topoLight: 305,
    topoLines: 50,
    bgSaved: {},
    bgParams: {},
    bgLooks: {},
    bgFavorites: [],
    bgRules: [],
    bgCircadianSlots: { ...CIRCADIAN_DEFAULTS },
    bgTheme: { ...THEME_STUDIO_DEFAULTS, helpersOff: [] },
    bgThemes: [],
};

export const STYLE_KEYS = ["bgDot", "bgBright", "bgGreen", "bgSpeed", "bgDensity", "bgPeak", "bgTint"] as const;
export const TOPO_KEYS = ["topoLevels", "topoDetail", "topoWarp", "topoRelief", "topoLight", "topoLines"] as const;

/* These values start stronger, as most of each picture is dark. */
const NEW_LOOK = { bgDot: 2, bgSpeed: 20, bgDensity: 100, bgBright: 60, bgGreen: 65, bgPeak: 60 };
const STYLE_DEFAULTS: Record<string, Partial<StyleValues>> = {
    dither: {},
    own: { bgDot: 2, bgBright: 70, bgGreen: 0, bgPeak: 50 },
    topo: { bgSpeed: 10, bgDensity: 250, bgPeak: 20 },
    aurora: { bgDot: 2, bgSpeed: 10, bgDensity: 100, bgPeak: 50 },
    stars: { bgDot: 2, bgSpeed: 10, bgDensity: 100, bgPeak: 15 },
    flow: { bgDot: 2, bgSpeed: 10, bgDensity: 100, bgPeak: 40 },
    mesh: { bgDot: 2, bgSpeed: 20, bgDensity: 100, bgPeak: 40 },
    fluted: { bgDot: 2, bgSpeed: 20, bgDensity: 100, bgPeak: 40 },
    paper: { bgDot: 1, bgSpeed: 10, bgDensity: 100, bgPeak: 20 },
    // Space (existing + new)
    hole: { ...NEW_LOOK, bgPeak: 70 }, galaxy: { ...NEW_LOOK, bgPeak: 65 }, planet: { ...NEW_LOOK, bgPeak: 55 },
    eclipse: { ...NEW_LOOK, bgPeak: 50 }, grid: { ...NEW_LOOK, bgPeak: 60 }, moon: { ...NEW_LOOK, bgPeak: 60, bgGreen: 40, bgBright: 75 },
    nebula: { ...NEW_LOOK, bgPeak: 45 }, orbits: { ...NEW_LOOK, bgPeak: 50 }, horseshoe: { ...NEW_LOOK, bgPeak: 55 }, ringneb: { ...NEW_LOOK, bgPeak: 55 },
    comet: { ...NEW_LOOK, bgPeak: 45 }, sun: { ...NEW_LOOK, bgPeak: 40, bgTint: "#e6903c" }, earth: { ...NEW_LOOK, bgPeak: 40 }, warp: { ...NEW_LOOK, bgPeak: 50 },
    meteors: { ...NEW_LOOK, bgPeak: 45 }, wormhole: { ...NEW_LOOK, bgPeak: 50 }, gwaves: { ...NEW_LOOK, bgPeak: 45 }, supernova: { ...NEW_LOOK, bgPeak: 48 },
    constellation: { ...NEW_LOOK, bgPeak: 45 },
    // Nature (existing + new)
    fjord: { ...NEW_LOOK, bgPeak: 60, bgGreen: 50 }, snow: { ...NEW_LOOK, bgPeak: 15 }, rain: { ...NEW_LOOK, bgPeak: 45, bgGreen: 50 },
    caustics: { ...NEW_LOOK, bgPeak: 50, bgGreen: 50 }, frost: { ...NEW_LOOK, bgPeak: 45, bgGreen: 45 }, sea: { ...NEW_LOOK, bgPeak: 50 },
    storm: { ...NEW_LOOK, bgPeak: 45 }, forest: { ...NEW_LOOK, bgPeak: 45, bgGreen: 50 }, jelly: { ...NEW_LOOK, bgPeak: 45 },
    depth: { ...NEW_LOOK, bgPeak: 45, bgGreen: 55 }, lava: { ...NEW_LOOK, bgPeak: 40, bgTint: "#e0703c" },
    dunes: { ...NEW_LOOK, bgPeak: 45, bgGreen: 50, bgTint: "#e6b566" }, clouds: { ...NEW_LOOK, bgPeak: 45, bgGreen: 55 },
    fireflies: { ...NEW_LOOK, bgPeak: 30 }, petals: { ...NEW_LOOK, bgPeak: 40 }, koi: { ...NEW_LOOK, bgPeak: 45 }, bubbles: { ...NEW_LOOK, bgPeak: 45 }, waterfall: { ...NEW_LOOK, bgPeak: 45, bgGreen: 50 }, autumn: { ...NEW_LOOK, bgPeak: 42, bgTint: "#e0703c" },
    dandelion: { ...NEW_LOOK, bgPeak: 45 },
    // Places & Cozy (existing + new)
    harbour: { ...NEW_LOOK, bgPeak: 40 }, embers: { ...NEW_LOOK, bgPeak: 40 }, glass: { ...NEW_LOOK, bgPeak: 45 },
    city: { ...NEW_LOOK, bgPeak: 40 }, lighthouse: { ...NEW_LOOK, bgPeak: 45 }, balloons: { ...NEW_LOOK, bgPeak: 45 },
    lanterns: { ...NEW_LOOK, bgPeak: 40 }, bridge: { ...NEW_LOOK, bgPeak: 45 },
    fireplace: { ...NEW_LOOK, bgPeak: 42, bgTint: "#e0703c" }, candle: { ...NEW_LOOK, bgPeak: 42, bgTint: "#e6b566" },
    torii: { ...NEW_LOOK, bgPeak: 45 }, cathedral: { ...NEW_LOOK, bgPeak: 46 },
    campfire: { ...NEW_LOOK, bgPeak: 42 },
    teahouse: { ...NEW_LOOK, bgPeak: 44, bgGreen: 52 },
    // Calm & Focus (existing + new)
    bokeh: { ...NEW_LOOK, bgPeak: 40 }, zengarden: { ...NEW_LOOK, bgPeak: 45, bgGreen: 45 }, incense: { ...NEW_LOOK, bgPeak: 45 },
    lavalamp: { ...NEW_LOOK, bgPeak: 48 },
    // Technical (existing + new)
    pulsar: { ...NEW_LOOK, bgPeak: 45 }, magnet: { ...NEW_LOOK, bgPeak: 55 }, plate: { ...NEW_LOOK, bgPeak: 45 }, gears: { ...NEW_LOOK, bgPeak: 45 },
    rope: { ...NEW_LOOK, bgPeak: 55, bgGreen: 50 }, stress: { ...NEW_LOOK, bgPeak: 30 }, vortex: { ...NEW_LOOK, bgPeak: 45 },
    buckle: { ...NEW_LOOK, bgPeak: 40 }, circuit: { ...NEW_LOOK, bgPeak: 45 }, radar: { ...NEW_LOOK, bgPeak: 40 }, sound: { ...NEW_LOOK, bgPeak: 35 },
    turbines: { ...NEW_LOOK, bgPeak: 45 }, pendulum: { ...NEW_LOOK, bgPeak: 45 }, network: { ...NEW_LOOK, bgPeak: 45 }, helix: { ...NEW_LOOK, bgPeak: 45 },
    astrolabe: { ...NEW_LOOK, bgPeak: 45 }, interference: { ...NEW_LOOK, bgPeak: 46 },
    attractor: { ...NEW_LOOK, bgPeak: 46 }, blueprint: { ...NEW_LOOK, bgPeak: 45 },
    // Art & Craft (existing + new)
    ink: { ...NEW_LOOK, bgPeak: 50 }, vinyl: { ...NEW_LOOK, bgPeak: 50 }, silk: { ...NEW_LOOK, bgPeak: 50 }, mosaic: { ...NEW_LOOK, bgPeak: 45 },
    sumie: { ...NEW_LOOK, bgPeak: 45, bgGreen: 42 }, woodblock: { ...NEW_LOOK, bgPeak: 46 }, artdeco: { ...NEW_LOOK, bgPeak: 46, bgTint: "#e6b566" },
    bauhaus: { ...NEW_LOOK, bgPeak: 46 }, origami: { ...NEW_LOOK, bgPeak: 46 },
    // Digital & Retro (existing + new)
    retro: { ...NEW_LOOK, bgPeak: 35 }, dotwave: { ...NEW_LOOK, bgPeak: 45 },
    coderain: { ...NEW_LOOK, bgPeak: 45 }, wireterrain: { ...NEW_LOOK, bgPeak: 44 }, hud: { ...NEW_LOOK, bgPeak: 45 },
    isocubes: { ...NEW_LOOK, bgPeak: 46 },
    equalizer: { ...NEW_LOOK, bgPeak: 45 },
    // Pattern & Geometry (existing + new)
    fractal: { ...NEW_LOOK, bgPeak: 50 }, hex: { ...NEW_LOOK, bgPeak: 55 }, quasi: { ...NEW_LOOK, bgPeak: 45 },
    guilloche: { ...NEW_LOOK, bgPeak: 45 }, paths: { ...NEW_LOOK, bgPeak: 50 }, sacred: { ...NEW_LOOK, bgPeak: 45 }, opart: { ...NEW_LOOK, bgPeak: 45 }, scales: { ...NEW_LOOK, bgPeak: 46 },
    // Myth & Fantasy
    ancientmap: { ...NEW_LOOK, bgPeak: 45, bgGreen: 52 },
    // Minimal & Light
    silkribbon: { ...NEW_LOOK, bgPeak: 48, bgBright: 54 }, monochrome: { ...NEW_LOOK, bgPeak: 46, bgBright: 54 },
    eclipsearc: { ...NEW_LOOK, bgPeak: 46, bgBright: 56 }, dotmatrix: { ...NEW_LOOK, bgPeak: 46, bgBright: 54 },
    // Scenic / Retro additions
    trainwindow: { ...NEW_LOOK, bgPeak: 46 },
    sakura: { ...NEW_LOOK, bgPeak: 48 }, whales: { ...NEW_LOOK, bgPeak: 46 },
    // Nordic & Arctic
    lofoten: { ...NEW_LOOK, bgPeak: 46 }, midnightsun: { ...NEW_LOOK, bgPeak: 48, bgTint: "#e6b566" }, auroracabin: { ...NEW_LOOK, bgPeak: 46 }, driftice: { ...NEW_LOOK, bgPeak: 46 },
    // Engineering & CAD
    cadtorus: { ...NEW_LOOK, bgPeak: 45 },
    turbineflow: { ...NEW_LOOK, bgPeak: 46 }, bamboogrove: { ...NEW_LOOK, bgPeak: 46 },
};

/* All values that the style keeps, at their defaults. */
export function styleDefaults(style: string): StyleValues {
    const out = {} as Record<string, number | string>;
    for (const k of STYLE_KEYS) out[k] = DEFAULTS[k];
    return { ...(out as unknown as StyleValues), ...STYLE_DEFAULTS[kindOf(style)] };
}

/* The values of any style: the active one, or a set that waits in bgSaved. */
export function valuesOf(s: VaultscapeSettings, style: string): StyleValues {
    if (style !== s.bgStyle) return { ...styleDefaults(style), ...s.bgSaved[style] };
    const { bgDot, bgBright, bgGreen, bgSpeed, bgDensity, bgPeak, bgTint } = s;
    return { bgDot, bgBright, bgGreen, bgSpeed, bgDensity, bgPeak, bgTint };
}

export function switchStyle(s: VaultscapeSettings, to: string): void {
    s.bgSaved[s.bgStyle] = valuesOf(s, s.bgStyle);
    const next = valuesOf(s, to);
    s.bgStyle = to;
    Object.assign(s, next);
}

export function paramOf(s: VaultscapeSettings, style: string, i: number): number {
    return s.bgParams[style]?.[i] ?? rowsOf(style)[i][5];
}

export function setParam(s: VaultscapeSettings, style: string, i: number, v: number): void {
    const list = s.bgParams[style] ?? rowsOf(style).map((r) => r[5]);
    list[i] = v;
    s.bgParams[style] = list;
}

/* A picture of yours has a new name or a new place: its settings go with it. */
export function renameStyle(s: VaultscapeSettings, from: string, to: string): boolean {
    let found = s.bgStyle === from;
    if (found) s.bgStyle = to;
    for (const list of [s.bgSaved, s.bgParams, s.bgLooks] as Record<string, unknown>[]) {
        if (!(from in list)) continue;
        list[to] = list[from];
        delete list[from];
        found = true;
    }
    const fi = s.bgFavorites.indexOf(from);
    if (fi >= 0) { s.bgFavorites[fi] = to; found = true; }
    for (const r of s.bgRules) if (r.style === from) { r.style = to; found = true; }
    for (const slot of Object.keys(s.bgCircadianSlots) as CircadianSlot[]) {
        if (s.bgCircadianSlots[slot] === from) { s.bgCircadianSlots[slot] = to; found = true; }
    }
    return found;
}

/* A picture of yours is gone: nothing uses it any more. */
export function forgetStyle(s: VaultscapeSettings, st: string): boolean {
    const count = () => JSON.stringify([s.bgFavorites, s.bgRules, s.bgCircadianSlots, s.bgBlendStyle, s.bgThemes]), before = count();
    const active = s.bgStyle === st;
    if (active) switchStyle(s, FIRST_STYLE);
    let found = active;
    for (const list of [s.bgSaved, s.bgParams, s.bgLooks] as Record<string, unknown>[]) {
        if (st in list) { delete list[st]; found = true; }
    }
    s.bgFavorites = s.bgFavorites.filter((x) => x !== st);
    s.bgRules = s.bgRules.filter((r) => r.style !== st);
    for (const slot of Object.keys(s.bgCircadianSlots) as CircadianSlot[]) if (s.bgCircadianSlots[slot] === st) s.bgCircadianSlots[slot] = CIRCADIAN_DEFAULTS[slot];
    if (s.bgBlendStyle === st) s.bgBlendStyle = "";
    for (const t of s.bgThemes) if (t.look?.style === st || t.look?.blendStyle === st) delete t.look;
    return found || count() !== before;
}

export function hasStyle(style: string): boolean {
    return kindOf(style) in STYLE_DEFAULTS;
}

/* The settings from the disk, with a default for each missing value. */
export function readSettings(data: unknown): VaultscapeSettings {
    const saved = (data ?? {}) as Partial<VaultscapeSettings>;
    const s: VaultscapeSettings = {
        ...DEFAULTS,
        ...saved,
        bgSaved: { ...saved.bgSaved },
        bgParams: { ...saved.bgParams },
        bgLooks: { ...saved.bgLooks },
        bgFavorites: Array.isArray(saved.bgFavorites) ? [...saved.bgFavorites] : [],
        bgRules: Array.isArray(saved.bgRules) ? saved.bgRules.map((r) => ({ ...r })) : [],
        bgCircadianSlots: { ...CIRCADIAN_DEFAULTS, ...(saved.bgCircadianSlots ?? {}) },
        bgTheme: readThemeStudio(saved.bgTheme),
        bgThemes: Array.isArray(saved.bgThemes) ? saved.bgThemes.map(readOwnTheme).filter((t) => t !== null) : [],
    };
    // Migrate legacy bgContrast boolean -> bgHarmony if bgHarmony was not yet saved.
    if (saved.bgHarmony === undefined) s.bgHarmony = s.bgContrast ? "complement" : "off";
    s.bgContrast = s.bgHarmony !== "off";
    // A new user starts with this style.
    if (!data) Object.assign(s, styleDefaults(FIRST_STYLE), { bgStyle: FIRST_STYLE });
    // Up to version 1.0.1 this went to 60 minutes.
    s.bgIdle = Math.min(MAX_IDLE, Math.max(0, Math.round(Number(s.bgIdle) || 0)));
    // A style that this version does not have.
    const known = (st: unknown) => typeof st === "string" && (st === "off" || kindOf(st) in STYLE_DEFAULTS);
    if (s.bgBlendStyle && !known(s.bgBlendStyle)) s.bgBlendStyle = "";
    s.bgFavorites = s.bgFavorites.filter(known);
    s.bgRules = s.bgRules.filter((r) => known(r.style));
    for (const slot of Object.keys(CIRCADIAN_DEFAULTS) as CircadianSlot[]) if (!known(s.bgCircadianSlots[slot])) s.bgCircadianSlots[slot] = CIRCADIAN_DEFAULTS[slot];
    if (!(kindOf(s.bgStyle) in STYLE_DEFAULTS)) Object.assign(s, styleDefaults(DEFAULTS.bgStyle), { bgStyle: DEFAULTS.bgStyle });
    return s;
}
