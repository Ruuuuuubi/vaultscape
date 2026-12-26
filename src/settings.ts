import { kindOf } from "./styles/own";
import { rowsOf } from "./styles/params";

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

/* The values that all styles share. */
export interface SharedValues {
    bgEnabled: boolean;
    bgStyle: string;     // see STYLES
    bgDim: number;       // calms the middle of the pane behind the text, percent
    bgSide: number;      // how strong it is over the side panels, 0 = off, percent
    bgPhoneMotion: boolean;
    bgAlways: boolean;   // true: also move while another window is in front
    bgDither: boolean;   // draw each style in dots
    bgDitherMode: string;   // the dot pattern, see DITHER_MODES
    bgContrast: boolean; // a second colour, opposite the accent on the colour wheel
    bgRibW: number;      // Fluted glass: the width of one glass rib, screen pixels
    bgSpeedAll: number;  // percent of each style's own speed
    bgZoom: number;      // percent of each style's own zoom, only the older styles
    bgPower: string;     // power saving: "off", "battery" (only on battery) or "on"
    bgIdle: number;      // minutes without use of Obsidian until the picture stands still, 0 = never
    bgVis: number;       // visibility of every style, 0 is the plain page
    bgFps: number;       // pictures per second
    bgDark: number;      // makes the whole picture darker, percent
    bgDarkText: number;  // darker behind the text, percent
    bgTextW: number;     // the width of the part behind the text, percent of the text column
    bgEdge: number;      // darker to the sides and corners of the page, percent
    bgSideDark: number;  // darker side panels, percent
    bgFolder: string;    // the vault folder with your own pictures and videos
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
    hole: { ...NEW_LOOK, bgPeak: 70 }, galaxy: { ...NEW_LOOK, bgPeak: 65 }, planet: { ...NEW_LOOK, bgPeak: 55 },
    eclipse: { ...NEW_LOOK, bgPeak: 50 }, grid: { ...NEW_LOOK, bgPeak: 60 }, fjord: { ...NEW_LOOK, bgPeak: 60, bgGreen: 50 },
    snow: { ...NEW_LOOK, bgPeak: 15 }, rain: { ...NEW_LOOK, bgPeak: 45, bgGreen: 50 }, caustics: { ...NEW_LOOK, bgPeak: 50, bgGreen: 50 },
    ink: { ...NEW_LOOK, bgPeak: 50 }, pulsar: { ...NEW_LOOK, bgPeak: 45 }, magnet: { ...NEW_LOOK, bgPeak: 55 },
    plate: { ...NEW_LOOK, bgPeak: 45 }, gears: { ...NEW_LOOK, bgPeak: 45 },
    rope: { ...NEW_LOOK, bgPeak: 55, bgGreen: 50 }, stress: { ...NEW_LOOK, bgPeak: 30 }, harbour: { ...NEW_LOOK, bgPeak: 40 },
    vinyl: { ...NEW_LOOK, bgPeak: 50 }, frost: { ...NEW_LOOK, bgPeak: 45, bgGreen: 45 }, sea: { ...NEW_LOOK, bgPeak: 50 }, moon: { ...NEW_LOOK, bgPeak: 60, bgGreen: 40, bgBright: 75 },
    nebula: { ...NEW_LOOK, bgPeak: 45 }, embers: { ...NEW_LOOK, bgPeak: 40 }, glass: { ...NEW_LOOK, bgPeak: 45 },
    fractal: { ...NEW_LOOK, bgPeak: 50 }, hex: { ...NEW_LOOK, bgPeak: 55 }, orbits: { ...NEW_LOOK, bgPeak: 50 },
    horseshoe: { ...NEW_LOOK, bgPeak: 55 }, ringneb: { ...NEW_LOOK, bgPeak: 55 },
    comet: { ...NEW_LOOK, bgPeak: 45 }, sun: { ...NEW_LOOK, bgPeak: 40, bgTint: "#e6903c" }, earth: { ...NEW_LOOK, bgPeak: 40 }, warp: { ...NEW_LOOK, bgPeak: 50 },
    storm: { ...NEW_LOOK, bgPeak: 45 }, forest: { ...NEW_LOOK, bgPeak: 45, bgGreen: 50 }, jelly: { ...NEW_LOOK, bgPeak: 45 }, depth: { ...NEW_LOOK, bgPeak: 45, bgGreen: 55 },
    lava: { ...NEW_LOOK, bgPeak: 40, bgTint: "#e0703c" }, dunes: { ...NEW_LOOK, bgPeak: 45, bgGreen: 50, bgTint: "#e6b566" }, vortex: { ...NEW_LOOK, bgPeak: 45 }, buckle: { ...NEW_LOOK, bgPeak: 40 },
    quasi: { ...NEW_LOOK, bgPeak: 45 }, retro: { ...NEW_LOOK, bgPeak: 35 },
    meteors: { ...NEW_LOOK, bgPeak: 45 }, clouds: { ...NEW_LOOK, bgPeak: 45, bgGreen: 55 }, fireflies: { ...NEW_LOOK, bgPeak: 30 }, petals: { ...NEW_LOOK, bgPeak: 40 }, city: { ...NEW_LOOK, bgPeak: 40 },
    circuit: { ...NEW_LOOK, bgPeak: 45 }, radar: { ...NEW_LOOK, bgPeak: 40 }, sound: { ...NEW_LOOK, bgPeak: 35 }, silk: { ...NEW_LOOK, bgPeak: 50 }, mosaic: { ...NEW_LOOK, bgPeak: 45 }, bokeh: { ...NEW_LOOK, bgPeak: 40 }, dotwave: { ...NEW_LOOK, bgPeak: 45 },
    wormhole: { ...NEW_LOOK, bgPeak: 50 }, gwaves: { ...NEW_LOOK, bgPeak: 45 }, lighthouse: { ...NEW_LOOK, bgPeak: 45 }, koi: { ...NEW_LOOK, bgPeak: 45 }, balloons: { ...NEW_LOOK, bgPeak: 45 }, lanterns: { ...NEW_LOOK, bgPeak: 40 }, bubbles: { ...NEW_LOOK, bgPeak: 45 },
    bridge: { ...NEW_LOOK, bgPeak: 45 }, turbines: { ...NEW_LOOK, bgPeak: 45 }, pendulum: { ...NEW_LOOK, bgPeak: 45 }, network: { ...NEW_LOOK, bgPeak: 45 }, helix: { ...NEW_LOOK, bgPeak: 45 }, guilloche: { ...NEW_LOOK, bgPeak: 45 }, paths: { ...NEW_LOOK, bgPeak: 50 },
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
    return found;
}

/* The settings from the disk, with a default for each missing value. */
export function readSettings(data: unknown): VaultscapeSettings {
    const saved = (data ?? {}) as Partial<VaultscapeSettings>;
    const s: VaultscapeSettings = { ...DEFAULTS, ...saved, bgSaved: { ...saved.bgSaved }, bgParams: { ...saved.bgParams }, bgLooks: { ...saved.bgLooks } };
    // A new user starts with this style.
    if (!data) Object.assign(s, styleDefaults(FIRST_STYLE), { bgStyle: FIRST_STYLE });
    // Up to version 1.0.1 this went to 60 minutes.
    s.bgIdle = Math.min(MAX_IDLE, Math.max(0, Math.round(Number(s.bgIdle) || 0)));
    // A style that this version does not have.
    if (!(kindOf(s.bgStyle) in STYLE_DEFAULTS)) Object.assign(s, styleDefaults(DEFAULTS.bgStyle), { bgStyle: DEFAULTS.bgStyle });
    return s;
}
