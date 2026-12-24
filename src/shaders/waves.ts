import { SHADE } from "./common";
/* The small hash h3() is "Hash without Sine" by David Hoskins, MIT licence.
 * The even noise in bayer() is interleaved gradient noise by Jorge Jimenez. */

// The 6 waves repeat every PERIOD across the diagonal, so they fill a pane
// of any shape. Without it, a tall or a very wide pane had an empty part
// (waves only at the top of a narrow pane).
const PERIOD = 1.5;

// One row per wave: centre, width, height, wiggle frequency, phase.
const BANDS = [
    [-0.35, 0.010, 0.55, 2.6, 0.3], [-0.08, 0.016, 0.9, 3.1, 1.4],
    [0.18, 0.008, 0.6, 2.2, 2.6], [0.42, 0.014, 1.0, 2.8, 0.9],
    [0.68, 0.009, 0.7, 3.4, 2.1], [0.90, 0.012, 0.5, 2.4, 0.0],
];

/* The wave height at point (x, y) and time t. The shader below does the
 * same sum. This copy finds the highest value, so the shader can scale the
 * result to 0..1. */
function waveField(x: number, y: number, t: number): number {
    const d = x - y * 0.75;
    let f = 0;
    for (const [c, wd, a, k, ph] of BANDS) {
        const cc = c + 0.04 * Math.sin(t * 0.21 + ph * 1.7);
        let q = d - cc - 0.09 * Math.sin(k * y + ph + t * 0.5) - 0.04 * Math.sin(2 * k * x + ph - t * 0.35);
        q = ((q + PERIOD / 2) % PERIOD + PERIOD) % PERIOD - PERIOD / 2;
        f += a * Math.exp(-q * q / wd);
    }
    return 1 - Math.exp(-1.6 * f);
}

/* The highest value of the waves at this zoom. */
export function fieldMax(density: number): number {
    let m = 0.001;
    for (let i = 0; i <= 96; i++) for (let j = 0; j <= 54; j++) {
        const x = (i / 96 - 0.5) * density + 0.5, y = (j / 54 - 0.5) * density + 0.5;
        m = Math.max(m, waveField(x, y, 0));
    }
    return m;
}

const BAND_GLSL = BANDS.map(([c, wd, a, k, ph]) =>
    `f += band(d, x, y, ${c.toFixed(3)}, ${wd.toFixed(3)}, ${a.toFixed(3)}, ${k.toFixed(3)}, ${ph.toFixed(3)});`).join("\n    ");

export const VERTEX = "attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }";

export const WAVES_FRAGMENT = `precision highp float;
uniform vec2 res, org, ref;
uniform float t, dens, fmax, bright, green, dim, halfW, fade, side, peak, dmode;
uniform float vis;   // Visibility: 0 is the plain page
uniform vec3 base, accent;
${SHADE}// ribW: the glass rib width of the Fluted glass style, in canvas pixels.
// cOn and contra: the Contrast colour option.
uniform float ribW, cOn;
uniform vec3 contra;
float b2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
// Dither modes. bayer() gives the threshold 0..1 of each dot
// for the selected mode, so every style gets every mode.
float h3(vec2 a) { vec3 q = fract(vec3(a.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float bayer4(vec2 a) { return b2(0.5 * a) * 0.25 + b2(a); }
float bayer(vec2 a) {
    a = floor(a);
    if (dmode < 0.5) return bayer4(a);                                  // Bayer 4x4
    if (dmode < 1.5) return bayer4(0.5 * a) * 0.25 + b2(a);             // Bayer 8x8
    if (dmode < 2.5) return h3(a + 0.37);                               // grain
    if (dmode < 3.5) return fract(52.9829189 * fract(dot(a, vec2(0.06711056, 0.00583715))));   // blue noise
    if (dmode < 4.5) {                                                  // halftone, 45 degrees
        vec2 q = mat2(0.7071, 0.7071, -0.7071, 0.7071) * (a + 0.5) / 5.0;
        return clamp(1.0 - length(fract(q) - 0.5) * 1.414, 0.0, 0.999);
    }
    // lines: the profile alone gave only 2 steps and flat bands
    return clamp(0.75 * (1.0 - abs(fract((a.y + 0.5) / 6.0) - 0.5) * 2.0) + 0.25 * bayer4(a), 0.0, 0.999);
}
// Contrast colour for every style: large, slow regions of the
// pane use the colour opposite the accent. The edge between them is soft.
float vn(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    return mix(mix(h3(i), h3(i + vec2(1.0, 0.0)), u.x), mix(h3(i + vec2(0.0, 1.0)), h3(i + vec2(1.0, 1.0)), u.x), u.y);
}
vec3 accentAt(vec2 rp) {
    if (cOn < 0.5) return accent;
    vec2 q = rp / ref.y * 1.8 + vec2(0.011, 0.007) * t;
    float r = 0.65 * vn(q) + 0.35 * vn(q * 2.1 + 5.3);
    return mix(accent, contra, smoothstep(0.38, 0.62, r));
}
float band(float d, float x, float y, float c, float wd, float a, float k, float ph) {
    float cc = c + 0.04 * sin(t * 0.21 + ph * 1.7);
    float q = d - cc - 0.09 * sin(k * y + ph + t * 0.5) - 0.04 * sin(2.0 * k * x + ph - t * 0.35);
    q = mod(q + ${PERIOD / 2}, ${PERIOD.toFixed(2)}) - ${PERIOD / 2};
    return a * exp(-q * q / wd);
}
void main() {
    // rp: pixel position from the top left of the note area. org is where
    // the note area starts on this canvas and ref is its size. For the note
    // area canvas org is 0 and ref is res. The side panel canvas uses the
    // same rp, so its waves continue the waves of the note area.
    vec2 rp = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) - org;
    vec2 fc = rp;
    bool inRoot = rp.x >= 0.0 && rp.y >= 0.0 && rp.x < ref.x && rp.y < ref.y;
    if (side > 0.0 && inRoot) { gl_FragColor = vec4(0.0); return; }
    // 0..1 over the height; the width follows a 16:9 frame, so a narrow pane
    // shows part of the waves and does not squeeze them.
    vec2 p = vec2(rp.x / (ref.y * 16.0 / 9.0), rp.y / ref.y);
    p = (p - 0.5) * dens + 0.5;
    float x = p.x, y = p.y, d = x - y * 0.75, f = 0.0;
    ${BAND_GLSL}
    f = clamp((1.0 - exp(-1.6 * f)) / fmax, 0.0, 1.0);
    float lvl = f < peak ? f / peak * 3.0 : 3.0 + (f - peak) / (1.0 - peak);
    float q = clamp(floor(lvl + bayer(fc)), 0.0, 4.0);
    float delta = 0.30 * bright;
    vec3 col = base + vec3(delta * min(q, 3.0) / 3.0);
    if (q > 3.5) col = mix(base + vec3(delta * 1.1), accentAt(fc), green);
    // Side panels: the canvas lies on top of the panels, so it draws only
    // the lit dots, with low opacity. The panel shows through the rest.
    if (side > 0.0) {
        // The lowest level fills most of the area. Leave it out, or the
        // whole panel gets a flat grey veil.
        float a = side * 0.6 * max(q - 1.0, 0.0) / 3.0;
        gl_FragColor = panel(col, a);
        return;
    }
    // Calm area: the full text column, with soft edges. A narrow Gaussian
    // here gave a dark stripe down the middle of the pane.
    float m = 1.0 - smoothstep(halfW, halfW + fade, abs(rp.x - ref.x * 0.5));
    // At most 80 %, so that 100 on the slider never hides the waves fully.
    col = mix(col, base, 0.8 * dim * m);
    gl_FragColor = vec4(mix(base, shaded(col, rp), vis), 1.0);
}`;
