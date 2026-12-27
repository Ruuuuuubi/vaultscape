/* Zero-network analytical Astronomical Sky & Lunar Phase calculator.
 * Uses compact Meeus / NOAA solar declination and synodic lunar equations to
 * compute real-time local solar elevation, twilight phase, and lunar phase
 * from only the device clock and optional latitude/longitude. */

import type { Rgb } from "./colors";

export interface AstroState {
    sunAltDeg: number;     // solar altitude in degrees (-90..+90)
    sunAzNorm: number;     // horizontal sun sweep 0..1 (East -> South -> West)
    moonPhase: number;     // synodic cycle 0..1 (0 = new, 0.5 = full)
    moonIllum: number;     // illuminated fraction 0..1
    moonLabel: string;     // e.g. "Waning gibbous 94%"
    skyLabel: string;      // e.g. "Blue hour", "Golden hour", "Daylight", "Polar night"
    twilight: number;      // 0 = deep night, 0.5 = twilight/golden hour, 1 = full daylight
    skyTint: Rgb;          // subtle natural ambient tint for optional sky colour sync
}

export const ASTRO_PRESETS: Record<string, { label: string; lat: number; lon: number }> = {
    london: { label: "London", lat: 51.51, lon: -0.13 },
    oslo: { label: "Oslo", lat: 59.91, lon: 10.75 },
    tromso: { label: "Tromsø", lat: 69.65, lon: 18.96 },
    cairo: { label: "Cairo", lat: 30.04, lon: 31.24 },
    newyork: { label: "New York", lat: 40.71, lon: -74.01 },
    tokyo: { label: "Tokyo", lat: 35.68, lon: 139.69 },
    sydney: { label: "Sydney", lat: -33.87, lon: 151.21 },
};

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;
const SYNODIC_MONTH = 29.530588853;
// Reference known New Moon: 2000-01-06 18:14 UTC (JD 2451550.26)
const NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14, 0);

function lunarPhaseInfo(ms: number): { phase: number; illum: number; label: string } {
    const days = (ms - NEW_MOON_MS) / 86400000;
    const phase = ((days % SYNODIC_MONTH) + SYNODIC_MONTH) % SYNODIC_MONTH / SYNODIC_MONTH;
    const illum = 0.5 * (1 - Math.cos(phase * 2 * Math.PI));
    const pct = Math.round(illum * 100);
    let name = "New moon";
    if (phase < 0.03 || phase > 0.97) name = "New moon";
    else if (phase < 0.22) name = "Waxing crescent";
    else if (phase < 0.28) name = "First quarter";
    else if (phase < 0.47) name = "Waxing gibbous";
    else if (phase < 0.53) name = "Full moon";
    else if (phase < 0.72) name = "Waning gibbous";
    else if (phase < 0.78) name = "Last quarter";
    else name = "Waning crescent";
    return { phase, illum, label: `${name} ${pct}%` };
}

function lerpRgb(a: Rgb, b: Rgb, k: number): Rgb {
    const t = Math.min(1, Math.max(0, k));
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

export function computeAstro(latDeg: number, lonDeg: number, date = new Date()): AstroState {
    const lat = Math.max(-89, Math.min(89, Number.isFinite(latDeg) ? latDeg : 51.51));
    const lon = Math.max(-180, Math.min(180, Number.isFinite(lonDeg) ? lonDeg : -0.13));

    // Fractional day of year & UTC hours
    const start = Date.UTC(date.getUTCFullYear(), 0, 1);
    const dayOfYear = (date.getTime() - start) / 86400000 + 1;
    const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;

    // Fractional year (radians), equation of time (minutes), solar declination (radians)
    const gamma = (2 * Math.PI / 365) * (dayOfYear - 1 + (utcHours - 12) / 24);
    const eqTime = 229.18 * (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma)
        - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));
    const decl = 0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma)
        - 0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma)
        - 0.002697 * Math.cos(3 * gamma) + 0.00148 * Math.sin(3 * gamma);

    // True solar time & hour angle
    const tst = ((utcHours * 60 + eqTime + 4 * lon) % 1440 + 1440) % 1440;
    const haDeg = tst / 4 - 180;
    const ha = haDeg * RAD;
    const latR = lat * RAD;

    const sinAlt = Math.sin(latR) * Math.sin(decl) + Math.cos(latR) * Math.cos(decl) * Math.cos(ha);
    const sunAltDeg = Math.asin(Math.max(-1, Math.min(1, sinAlt))) * DEG;
    // Normalized East (0.12) -> Noon (0.50) -> West (0.88)
    const sunAzNorm = Math.min(0.92, Math.max(0.08, 0.5 + (haDeg / 180) * 0.44));

    // Sky phase classification & subtle ambient twilight palette
    let skyLabel = "Night";
    if (sunAltDeg >= 8) skyLabel = "Day";
    else if (sunAltDeg >= -1) skyLabel = "Golden hour";
    else if (sunAltDeg >= -7) skyLabel = "Blue hour";
    else if (sunAltDeg >= -14) skyLabel = "Twilight";
    else skyLabel = "Deep night";

    const twilight = Math.min(1, Math.max(0, (sunAltDeg + 14) / 28));
    const deepNight: Rgb = [0.22, 0.52, 0.64];   // arctic midnight teal-indigo
    const blueHour: Rgb = [0.36, 0.58, 0.88];    // Nordic blue hour
    const goldenHour: Rgb = [0.92, 0.66, 0.34];  // warm amber golden hour
    const daylight: Rgb = [0.46, 0.78, 0.72];    // crisp sky cyan-emerald

    let skyTint: Rgb;
    if (sunAltDeg < -6) skyTint = lerpRgb(deepNight, blueHour, (sunAltDeg + 16) / 10);
    else if (sunAltDeg < 2) skyTint = lerpRgb(blueHour, goldenHour, (sunAltDeg + 6) / 8);
    else skyTint = lerpRgb(goldenHour, daylight, (sunAltDeg - 2) / 12);

    const moon = lunarPhaseInfo(date.getTime());
    return {
        sunAltDeg,
        sunAzNorm,
        moonPhase: moon.phase,
        moonIllum: moon.illum,
        moonLabel: moon.label,
        skyLabel,
        twilight,
        skyTint,
    };
}

export function formatAstroSummary(a: AstroState): string {
    return `Now: ${a.skyLabel.toLowerCase()}. The sun is ${Math.abs(a.sunAltDeg).toFixed(0)} degrees ${a.sunAltDeg >= 0 ? "above" : "below"} the horizon. ${a.moonLabel}.`;
}
