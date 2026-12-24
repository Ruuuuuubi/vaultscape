import { SHADE } from "./common";
/* The small hash h3() is "Hash without Sine" by David Hoskins, MIT licence.
 * The even noise in bayer() is interleaved gradient noise by Jorge Jimenez. */

/* Topographic: contour lines of a slow height map,
 * like a map of hills, with hill shading: the slopes that face a light in
 * the upper left glow in the accent colour, the slopes behind the ridges
 * stay dark.
 * Two layers of fractal noise drift in different directions, so the hills
 * change shape. Same uniforms as the dither shader. The canvas has one
 * pixel per device pixel, so the lines stay thin. */
export const TOPO_FRAGMENT = `precision highp float;
uniform vec2 res, org, ref;
uniform float t, dens, bright, green, dim, halfW, fade, side;
uniform float vis;   // Visibility: 0 is the plain page
uniform float levels, detail, warp, relief, lightA, lineK, peak, dith, dmode;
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
// oct: 5 octaves give the contour lines small random bends. The shading
// uses 3 octaves, or the glow breaks into blotches.
float H(vec2 p, int oct) {
    // Domain warp: the map is bent by a second noise field, so ridges
    // twist and the line spacing varies, as on a real mountain.
    vec2 w = vec2(fbm(p * 0.6 + vec2(1.7, 9.2) + 0.010 * t, 2), fbm(p * 0.6 + vec2(8.3, 2.8) - 0.008 * t, 2));
    p += 1.8 * warp * (w - 0.45);
    float h = 0.62 * fbm(p + vec2(0.020, 0.011) * t, oct) + 0.38 * fbm(p * 0.7 + vec2(5.2, 1.3) - vec2(0.013, -0.017) * t, oct);
    // A soft floor, not a cut: a flat area has a line on every pixel and
    // showed as a grey patch.
    h = log(1.0 + exp(6.0 * (h - 0.18) / 0.55)) / 6.0;
    return h * (0.2 + 0.8 * h);              // steep peaks, wide flat valleys
}
void main() {
    vec2 rp = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) - org;
    bool inRoot = rp.x >= 0.0 && rp.y >= 0.0 && rp.x < ref.x && rp.y < ref.y;
    if (side > 0.0 && inRoot) { gl_FragColor = vec4(0.0); return; }
    float sc = 1.0 * dens / ref.y;           // map units per pixel
    vec2 p = rp * sc;
    // Contour lines, from the fine gradient.
    float e = 1.5;                           // finite step, in pixels
    float h = H(p, 5), hx = H(p + vec2(e * sc, 0.0), 5), hy = H(p + vec2(0.0, e * sc), 5);
    float g = length(vec2(hx - h, hy - h)) / e;   // height change per pixel
    float N = levels;                        // contour levels over the height
    float v = h * N;
    float dist = abs(fract(v - 0.5) - 0.5) / max(g * N, 1e-5);   // pixels to the nearest line
    float line = 1.0 - smoothstep(0.30, 1.15, dist);
    float major = mod(floor(v + 0.5), 5.0) < 0.5 ? 1.0 : 0.0;
    // Hill shading. The normal comes from the same map as the lines, with
    // a short step, so the light follows the contours. A wide step gave
    // glow patches that did not match the lines. The two finest octaves
    // are left out: on their own they gave a mottled, cloudy glow. The
    // light is linear in the angle: a smoothstep gave hard edges.
    const float E = 0.025;                   // step, in map units
    vec2 gr = vec2(H(p + vec2(E, 0.0), 3) - H(p - vec2(E, 0.0), 3), H(p + vec2(0.0, E), 3) - H(p - vec2(0.0, E), 3)) / (2.0 * E);
    vec3 n = normalize(vec3(-gr * 6.0 * relief, 1.0));
    float la0 = radians(lightA);             // 0 = from the top, clockwise
    vec3 L = normalize(vec3(sin(la0), -cos(la0), 0.50));
    float d0 = dot(n, L);
    float lit = clamp((d0 - 0.75 * L.z) / (1.0 - 0.75 * L.z), 0.0, 1.0);
    lit *= 0.6 + 0.4 * smoothstep(0.1, 0.8, h);   // a little more light near the peaks
    float dark = clamp((0.75 * L.z - d0) / (0.75 * L.z), 0.0, 1.0);
    // Colours: the accent colour from Settings > Appearance, used as it is.
    // The ground is the theme background, grey as in the dither style.
    // Grey relief as in the dither style: the whole map is a
    // light grey over the background, lighter on the lit slopes and darker
    // behind the ridges. Only the brightest part of the lit slopes, set by
    // the Accent share slider (peak), turns to the accent colour.
    vec3 teal = accentAt(rp);
    vec3 ground = base;
    float gl0 = clamp(0.45 + 0.55 * lit - 0.45 * dark, 0.0, 1.0);
    vec3 greyCol = base + vec3(0.30 * bright * gl0);
    vec3 glowCol = mix(greyCol, teal, green);    // as the dither peaks
    vec3 lineCol = mix(teal, vec3(1.0), 0.55);   // the accent, lighter
    // lit seldom passes 0.6, so the share maps onto 0..0.5 of lit.
    float ga = smoothstep(0.5 * peak - 0.10, 0.5 * peak + 0.30, lit);   // a wide, soft edge
    float la = clamp(line * (0.16 + 0.84 * lit) * (1.0 - 0.5 * dark) * (1.0 + 0.6 * major) * (0.5 + bright) * 2.0 * lineK, 0.0, 1.0);
    // Dither option: the same ordered 4x4 dots as the dither
    // style. The grey takes 4 levels, and each dot is fully grey, accent or
    // line. One canvas pixel is one dot, so the dot size slider applies.
    if (dith > 0.5) {
        float b = bayer(rp);
        greyCol = base + vec3(0.30 * bright * floor(gl0 * 3.0 + b) / 3.0);
        glowCol = mix(greyCol, teal, green);
        ga = ga > b ? 1.0 : 0.0;
        // Lines with dither: the near-white line dots were far
        // too strong. The line is now a soft band of about 3 dots each side,
        // in the lightest grey with a little accent, and only part of the
        // dots in the band light up, so it reads as a gradient.
        float band = 1.0 - smoothstep(0.4, 3.2, dist);
        la = clamp(band * (0.25 + 0.75 * lit) * (1.0 - 0.5 * dark) * (1.0 + 0.4 * major) * lineK * 1.5, 0.0, 0.9);
        lineCol = mix(base + vec3(0.45 * bright), teal, 0.35 * green);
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
    // Same contrast as the dither waves, so text stays easy to read: the
    // 95th percentile colour step from the ground was 135 of 255 against
    // 66 for dither. STRENGTH brings it down.
    const float STRENGTH = 0.80;   // measured against the dither style
    col = ground + (col - ground) * STRENGTH;
    float m = 1.0 - smoothstep(halfW, halfW + fade, abs(rp.x - ref.x * 0.5));
    col = mix(col, ground, 0.8 * dim * m);
    gl_FragColor = vec4(mix(base, shaded(col, rp), vis), 1.0);
}`;
