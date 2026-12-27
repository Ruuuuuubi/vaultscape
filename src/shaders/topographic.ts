import { SHADE, SHADER_UTILS } from "./common";
/* The small hash h3() is "Hash without Sine" by David Hoskins, MIT licence.
 * The even noise in bayer() is interleaved gradient noise by Jorge Jimenez. */

/* Topographic: contour lines of a slow height map,
 * like a map of hills, with hill shading: the slopes that face a light in
 * the upper left glow in the accent colour, the slopes behind the ridges
 * stay dark. Works cleanly on both dark and light themes. */
export const TOPO_FRAGMENT = `precision highp float;
uniform vec2 res, org, ref;
uniform float t, dens, bright, green, dim, halfW, fade, side;
uniform float vis;   // Visibility: 0 is the plain page
uniform float levels, detail, warp, relief, lightA, lineK, peak, dith, dmode;
uniform vec3 base, accent;
${SHADE}${SHADER_UTILS}
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p, int oct) {
    float h = 0.0, a = 0.5;
    mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
    for (int i = 0; i < 5; i++) {
        if (i >= oct) break;
        // detail scales the fine octaves: they make the small rings.
        h += a * noise(p) * (i >= 2 ? 2.0 * detail : 1.0);
        p = m * p; a *= 0.40;
    }
    return h;
}
float H(vec2 p, int oct) {
    vec2 w = vec2(fbm(p * 0.6 + vec2(1.7, 9.2) + 0.010 * t, 2), fbm(p * 0.6 + vec2(8.3, 2.8) - 0.008 * t, 2));
    p += 1.8 * warp * (w - 0.45);
    float h = 0.62 * fbm(p + vec2(0.020, 0.011) * t, oct) + 0.38 * fbm(p * 0.7 + vec2(5.2, 1.3) - vec2(0.013, -0.017) * t, oct);
    h = log(1.0 + exp(6.0 * (h - 0.18) / 0.55)) / 6.0;
    return h * (0.2 + 0.8 * h);              // steep peaks, wide flat valleys
}
void main() {
    vec2 rp0 = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) - org;
    bool inRoot = rp0.x >= 0.0 && rp0.y >= 0.0 && rp0.x < ref.x && rp0.y < ref.y;
    if (side > 0.0 && inRoot) { gl_FragColor = vec4(0.0); return; }
    vec2 rp = parallaxRp(rp0);
    float sc = 1.0 * dens / ref.y;           // map units per pixel
    vec2 p = rp * sc;
    float e = 1.5;                           // finite step, in pixels
    float h = H(p, 5), hx = H(p + vec2(e * sc, 0.0), 5), hy = H(p + vec2(0.0, e * sc), 5);
    float g = length(vec2(hx - h, hy - h)) / e;   // height change per pixel
    float N = levels;                        // contour levels over the height
    float v = h * N;
    float dist = abs(fract(v - 0.5) - 0.5) / max(g * N, 1e-5);   // pixels to the nearest line
    float line = 1.0 - smoothstep(0.30, 1.15, dist);
    float major = mod(floor(v + 0.5), 5.0) < 0.5 ? 1.0 : 0.0;
    const float E = 0.025;
    vec2 gr = vec2(H(p + vec2(E, 0.0), 3) - H(p - vec2(E, 0.0), 3), H(p + vec2(0.0, E), 3) - H(p - vec2(0.0, E), 3)) / (2.0 * E);
    vec3 n = normalize(vec3(-gr * 6.0 * relief, 1.0));
    float la0 = radians(lightA);             // 0 = from the top, clockwise
    vec3 L = normalize(vec3(sin(la0), -cos(la0), 0.50));
    float d0 = dot(n, L);
    float lit = clamp((d0 - 0.75 * L.z) / (1.0 - 0.75 * L.z), 0.0, 1.0);
    lit *= 0.6 + 0.4 * smoothstep(0.1, 0.8, h);
    float dark = clamp((0.75 * L.z - d0) / (0.75 * L.z), 0.0, 1.0);
    float lightPage = step(0.5, dot(base, vec3(0.3333)));
    vec3 teal = accentAt(rp);
    vec3 ground = base;
    float gl0 = clamp(0.45 + 0.55 * lit - 0.45 * dark, 0.0, 1.0);
    vec3 greyCol = base + vec3(mix(0.30, -0.32, lightPage) * bright * gl0);
    vec3 glowCol = mix(greyCol, mix(teal, teal * 0.65, lightPage), green);
    vec3 lineCol = mix(mix(teal, vec3(1.0), 0.55), mix(teal * 0.45, vec3(0.05), 0.35), lightPage);
    float ga = smoothstep(0.5 * peak - 0.10, 0.5 * peak + 0.30, lit);
    float la = clamp(line * (0.16 + 0.84 * lit) * (1.0 - 0.5 * dark) * (1.0 + 0.6 * major) * (0.5 + bright) * 2.0 * lineK, 0.0, 1.0);
    if (dith > 0.5) {
        float b = bayer(rp0);
        greyCol = base + vec3(mix(0.30, -0.32, lightPage) * bright * floor(gl0 * 3.0 + b) / 3.0);
        glowCol = mix(greyCol, mix(teal, teal * 0.65, lightPage), green);
        ga = ga > b ? 1.0 : 0.0;
        float band = 1.0 - smoothstep(0.4, 3.2, dist);
        la = clamp(band * (0.25 + 0.75 * lit) * (1.0 - 0.5 * dark) * (1.0 + 0.4 * major) * lineK * 1.5, 0.0, 0.9);
        lineCol = mix(base + vec3(mix(0.45, -0.45, lightPage) * bright), teal, 0.35 * green);
        la = la > b ? 1.0 : 0.0;
    }
    if (side > 0.0) {
        float a = side * 0.45 * clamp(la * 0.9 + gl0 * 0.4 + ga * 0.5, 0.0, 1.0);
        vec3 c = la > 0.05 ? lineCol : mix(greyCol, glowCol, ga);
        gl_FragColor = panel(c, a);
        return;
    }
    vec3 col = mix(greyCol, glowCol, ga);
    col = mix(col, lineCol, la);
    const float STRENGTH = 0.80;
    col = ground + (col - ground) * STRENGTH;
    col = finishCol(col, rp0, teal, grainAt(rp0));
    float m = 1.0 - smoothstep(halfW, halfW + fade, abs(rp0.x - ref.x * 0.5));
    col = mix(col, ground, 0.8 * dim * m);
    gl_FragColor = vec4(mix(base, shaded(col, rp0), vis), 1.0);
}`;
