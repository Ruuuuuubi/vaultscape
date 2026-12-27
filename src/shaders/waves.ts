import { SHADE, SHADER_UTILS } from "./common";
/* The small hash h3() is "Hash without Sine" by David Hoskins, MIT licence.
 * The even noise in bayer() is interleaved gradient noise by Jorge Jimenez. */

const PERIOD = 1.5;

const BANDS = [
    [-0.35, 0.010, 0.55, 2.6, 0.3], [-0.08, 0.016, 0.9, 3.1, 1.4],
    [0.18, 0.008, 0.6, 2.2, 2.6], [0.42, 0.014, 1.0, 2.8, 0.9],
    [0.68, 0.009, 0.7, 3.4, 2.1], [0.90, 0.012, 0.5, 2.4, 0.0],
];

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
${SHADE}${SHADER_UTILS}
float band(float d, float x, float y, float c, float wd, float a, float k, float ph) {
    float cc = c + 0.04 * sin(t * 0.21 + ph * 1.7);
    float q = d - cc - 0.09 * sin(k * y + ph + t * 0.5) - 0.04 * sin(2.0 * k * x + ph - t * 0.35);
    q = mod(q + ${PERIOD / 2}, ${PERIOD.toFixed(2)}) - ${PERIOD / 2};
    return a * exp(-q * q / wd);
}
void main() {
    vec2 rp0 = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) - org;
    bool inRoot = rp0.x >= 0.0 && rp0.y >= 0.0 && rp0.x < ref.x && rp0.y < ref.y;
    if (side > 0.0 && inRoot) { gl_FragColor = vec4(0.0); return; }
    vec2 rp = parallaxRp(rp0);
    vec2 p = vec2(rp.x / (ref.y * 16.0 / 9.0), rp.y / ref.y);
    p = (p - 0.5) * dens + 0.5;
    float x = p.x, y = p.y, d = x - y * 0.75, f = 0.0;
    ${BAND_GLSL}
    f = clamp((1.0 - exp(-1.6 * f)) / fmax, 0.0, 1.0);
    float lvl = f < peak ? f / peak * 3.0 : 3.0 + (f - peak) / (1.0 - peak);
    float q = clamp(floor(lvl + bayer(rp0)), 0.0, 4.0);
    float lightPage = step(0.5, dot(base, vec3(0.3333)));
    float delta = mix(0.30, -0.32, lightPage) * bright;
    vec3 acc = accentAt(rp);
    vec3 col = base + vec3(delta * min(q, 3.0) / 3.0);
    if (q > 3.5) col = mix(base + vec3(delta * 1.1), mix(acc, acc * 0.65, lightPage), green);
    if (side > 0.0) {
        float a = side * 0.6 * max(q - 1.0, 0.0) / 3.0;
        gl_FragColor = panel(col, a);
        return;
    }
    col = finishCol(col, rp0, acc, grainAt(rp0));
    float m = 1.0 - smoothstep(halfW, halfW + fade, abs(rp0.x - ref.x * 0.5));
    col = mix(col, base, 0.8 * dim * m);
    gl_FragColor = vec4(mix(base, shaded(col, rp0), vis), 1.0);
}`;
