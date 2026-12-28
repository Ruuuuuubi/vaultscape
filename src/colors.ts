/* The second colour, and the choices of the settings page that need no style. */

export type Rgb = [number, number, number];

export const HARMONY_MODES: Record<string, string> = {
    off: "None",
    complement: "The opposite colour",
    analogous: "Close to yours",
    split: "Two opposite colours",
    triadic: "Three colours",
    aurora: "Slow rainbow",
    custom: "Your own",
};

export const REACT_MODES: Record<string, string> = {
    off: "Off",
    glow: "Soft light",
    parallax: "Moves with it",
    both: "Both",
};

export const ROTATE_OPTIONS: Record<string, string> = {
    0: "Never",
    5: "Every 5 minutes",
    15: "Every 15 minutes",
    30: "Every 30 minutes",
    60: "Every hour",
    1440: "Once a day",
};

export const ROTATE_POOLS: Record<string, string> = {
    favorites: "Favourites",
    group: "The group of this style",
    all: "All styles",
    own: "My pictures",
};

export const ATMOS_MODES: Record<string, string> = {
    off: "None",
    rain: "Rain",
    snow: "Snow",
    fireflies: "Fireflies",
    stars: "Stars",
    sunbeams: "Sunbeams",
    bloom: "Mist",
    scanlines: "Lines of an old screen",
};

export const BLEND_MODES: Record<string, string> = {
    screen: "Light on light",
    lighten: "The brightest wins",
    "plus-lighter": "Add",
    "soft-light": "Soft",
    overlay: "Strong contrast",
    "color-dodge": "Glow",
};

export type CircadianSlot = "morning" | "day" | "evening" | "night";

export const CIRCADIAN_LABELS: Record<CircadianSlot, string> = {
    morning: "Morning, from 6",
    day: "Day, from 11",
    evening: "Evening, from 17",
    night: "Night, from 21",
};

export const CIRCADIAN_DEFAULTS: Record<CircadianSlot, string> = {
    morning: "lofoten",
    day: "topo",
    evening: "midnightsun",
    night: "fireplace",
};

export function circadianSlotForHour(hour: number): CircadianSlot {
    if (hour >= 6 && hour < 11) return "morning";
    if (hour >= 11 && hour < 17) return "day";
    if (hour >= 17 && hour < 21) return "evening";
    return "night";
}

export interface PresetPayload {
    style: string;
    p?: (number | null)[];
    tint?: string;
    harmony?: string;
    tint2?: string;
    atmos?: string;
    atmosStr?: number;
    blendStyle?: string;
    blendMode?: string;
    blendMix?: number;
    grain?: number;
    bright?: number;
    green?: number;
    dith?: boolean;
    dmode?: string;
}

/* Settings as one line of text that you can send, and back. */
export function encodeText(mark: string, data: unknown): string {
    let bin = "";
    for (const b of new TextEncoder().encode(JSON.stringify(data))) bin += String.fromCharCode(b);
    return mark + window.btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function decodeText(mark: string, raw: string): unknown {
    const text = raw.replace(/\s+/g, "");
    if (!text.startsWith(mark) || text.length > 20000) return null;
    try {
        const b64 = text.slice(mark.length).replace(/-/g, "+").replace(/_/g, "/");
        const bin = window.atob(b64 + "=".repeat((4 - b64.length % 4) % 4));
        return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))) as unknown;
    } catch {
        return null;
    }
}
export function encodePreset(payload: PresetPayload): string { return encodeText("VS2:", payload); }
export function decodePreset(raw: string): PresetPayload | null {
    const data = decodeText("VS2:", raw) as Partial<PresetPayload> | null;
    return data && typeof data.style === "string" && data.style ? data as PresetPayload : null;
}

export function hexRgb(hex: string): Rgb {
    const clean = hex.startsWith("#") ? hex.slice(1) : hex;
    if (clean.length !== 6) return [0.5, 0.4, 0.9];
    return [
        parseInt(clean.slice(0, 2), 16) / 255,
        parseInt(clean.slice(2, 4), 16) / 255,
        parseInt(clean.slice(4, 6), 16) / 255,
    ];
}

export function rgbHex(c: Rgb): string {
    return "#" + c.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, "0")).join("");
}

function rgbToHsl([r, g, b]: Rgb): [number, number, number] {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    const l = (mx + mn) / 2;
    if (d < 1e-6) return [0, 0, l];
    const s = d / (1 - Math.abs(2 * l - 1));
    let h = 0;
    if (mx === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (mx === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
    return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): Rgb {
    h = ((h % 1) + 1) % 1;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs((h * 6) % 2 - 1));
    const m = l - c / 2;
    let r = 0, g = 0, b = 0;
    const sector = Math.floor(h * 6);
    if (sector === 0) [r, g, b] = [c, x, 0];
    else if (sector === 1) [r, g, b] = [x, c, 0];
    else if (sector === 2) [r, g, b] = [0, c, x];
    else if (sector === 3) [r, g, b] = [0, x, c];
    else if (sector === 4) [r, g, b] = [x, 0, c];
    else [r, g, b] = [c, 0, x];
    return [r + m, g + m, b + m];
}

export function hexHsl(hex: string): [number, number, number] { return rgbToHsl(hexRgb(hex)); }
export function hslHex(h: number, s: number, l: number): string { return rgbHex(hslToRgb(h, Math.min(1, Math.max(0, s)), Math.min(1, Math.max(0, l)))); }

function shiftHue(rgb: Rgb, deg: number): Rgb {
    const [h, s, l] = rgbToHsl(rgb);
    return hslToRgb(h + deg / 360, s, l);
}

/* Computes the shader harmony mode (0..3) and secondary/tertiary colours. */
export function harmonyColours(accent: Rgb, mode: string, tint2: string): { harm: number; c1: Rgb; c2: Rgb } {
    if (mode === "off") return { harm: 0, c1: accent, c2: accent };
    if (mode === "complement") {
        // Exact HSL complement (matches 1.2.0 formula: max + min - c).
        const mx = Math.max(...accent), mn = Math.min(...accent);
        const c1: Rgb = [mx + mn - accent[0], mx + mn - accent[1], mx + mn - accent[2]];
        return { harm: 1, c1, c2: c1 };
    }
    if (mode === "analogous") {
        const c1 = shiftHue(accent, 38);
        return { harm: 1, c1, c2: shiftHue(accent, -38) };
    }
    if (mode === "split") {
        const c1 = shiftHue(accent, 150);
        return { harm: 1, c1, c2: shiftHue(accent, -150) };
    }
    if (mode === "triadic") {
        return { harm: 2, c1: shiftHue(accent, 120), c2: shiftHue(accent, -120) };
    }
    if (mode === "aurora") {
        return { harm: 3, c1: shiftHue(accent, 55), c2: shiftHue(accent, -55) };
    }
    // Custom second colour
    const c1 = tint2 ? hexRgb(tint2) : shiftHue(accent, 180);
    return { harm: 1, c1, c2: c1 };
}
