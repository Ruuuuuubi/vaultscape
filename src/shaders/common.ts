/* The small hash h3() is "Hash without Sine" by David Hoskins, MIT licence.
 * The even noise in bayer() is interleaved gradient noise by Jorge Jimenez. */

/* The darkness options. All styles use them, so they are one part. shadeC is
 * black, or white on a light theme: there the notes have dark text. */
export const SHADE = `
uniform float darkAll, darkText, darkEdge, darkSide;
uniform vec3 shadeC;
vec3 shaded(vec3 col, vec2 rp) {
    // 1 behind the text, 0 beside it, with a wide edge: black shows an edge soon.
    float text = 1.0 - smoothstep(halfW - 0.6 * fade, halfW + 2.4 * fade, abs(rp.x - ref.x * 0.5));
    float edge = smoothstep(0.45, 1.35, length(2.0 * rp / ref - 1.0));
    return mix(col, shadeC, 1.0 - (1.0 - 0.95 * darkAll) * (1.0 - 0.85 * darkText * text) * (1.0 - 0.90 * darkEdge * edge));
}
// The canvas over the side panels: the picture on top of a dark, see-through layer.
vec4 panel(vec3 col, float al) {
    float d = 0.6 * darkSide * (1.0 - al);
    return vec4(col * al + shadeC * d, al + d);
}
`;

/* The common part of all other styles. Each style gives only a field()
 * function: a grey level g (0..1) and an accent amount a (0..1) for each
 * pixel. The common part does the dither, the colours, the side panels and
 * the calm area, the same way for each style. */
export const COMMON_HEAD = `precision highp float;
uniform vec2 res, org, ref;
uniform float t, dens, bright, green, dim, halfW, fade, side, peak, dith, dmode;
uniform float vis;   // Visibility: 0 is the plain page
uniform float kp[10];   // the own sliders of the style, see STYLE_PARAMS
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
// A field can set these two. c2: the amount of the contrast
// colour. vivid: 1 gives strong colours (Mesh gradient).
float c2 = 0.0, vivid = 0.0, ownC = 0.0;   // ownC: the field places the contrast colour itself
float ink = 0.0, hot = 0.0, wh = 0.72;                // new styles: darker than the background, and white-hot
float fbm(vec2 p) {
    float h = 0.0, a = 0.5;
    mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
    for (int i = 0; i < 4; i++) { h += a * noise(p); p = m * p; a *= 0.5; }
    return h / 0.9375;
}
// A line on each whole value of v. gpx is the change of v per pixel.
// With dither the line is a wide, soft band, as in Topographic.
float contour(float v, float gpx) {
    float d = abs(fract(v - 0.5) - 0.5) / max(gpx, 1e-5);
    return dith > 0.5 ? 1.0 - smoothstep(0.4, 3.2, d) : 1.0 - smoothstep(0.3, 1.15, d);
}
`;

export const COMMON_MAIN = `
void main() {
    vec2 rp = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) - org;
    bool inRoot = rp.x >= 0.0 && rp.y >= 0.0 && rp.x < ref.x && rp.y < ref.y;
    if (side > 0.0 && inRoot) { gl_FragColor = vec4(0.0); return; }
    float px = dens / ref.y;                 // map units per pixel
    float g = 0.0, a = 0.0;
    field(rp, rp * px, px, g, a);
    g = clamp(g, 0.0, 1.0);
    a = clamp(a, 0.0, 1.0);
    c2 = clamp(c2, 0.0, 1.0);
    if (cOn < 0.5) { a = max(a, c2); c2 = 0.0; }   // contrast colour off: all accent
    if (dith > 0.5) {
        float b = bayer(rp);
        g = floor(g * 3.0 + b) / 3.0;
        bool useC = c2 > a;
        a = (!useC && a > b) ? 1.0 : 0.0;
        c2 = (useC && c2 > b) ? 1.0 : 0.0;
        ink = clamp(ink, 0.0, 1.0) > b ? 1.0 : 0.0;
        hot = clamp(hot, 0.0, 1.0) > b ? 1.0 : 0.0;
    }
#ifdef FRESH
    // On a light theme the picture is drawn darker than the page.
    float lightPage = step(0.5, dot(base, vec3(0.3333)));
    float amt = min(1.0, 1.7 * bright);
    vec3 grey = base + vec3(mix(0.42, -0.42, lightPage) * bright * g);
#else
    vec3 grey = base + vec3(0.30 * bright * g);
#endif
    float gk = vivid > 0.5 ? min(1.0, 0.45 + 1.6 * green) : green;
    vec3 acc = ownC > 0.5 ? accent : accentAt(rp);
    vec3 col = mix(grey, mix(grey, acc, gk), a);
    col = mix(col, mix(grey, contra, gk), c2);
#ifdef FRESH
    // The accent takes the light of the picture, or it lies on it as a flat
    // patch. Then the white-hot part, and the part darker than the page.
    vec3 tone = mix(acc, contra, c2 > a ? 1.0 : 0.0);
    col = mix(base, mix(grey, mix(base, mix(tone, tone * 0.55, lightPage), amt), gk * max(a, c2)), smoothstep(0.0, 0.95, g));
    col = mix(col, mix(mix(tone, vec3(1.0), wh), tone * 0.35, lightPage), clamp(hot, 0.0, 1.0) * amt * mix(0.35 + 0.65 * gk, 1.0, smoothstep(0.72, 0.93, wh)));
    col = mix(col, base * mix(0.30, 0.86, lightPage), clamp(ink, 0.0, 1.0) * amt * 0.9);
    vivid = 0.0;
#endif
    // Vivid: the colour fades into the background with the light, or the
    // blobs showed as flat discs.
    col = base + (col - base) * (vivid > 0.5 ? smoothstep(0.0, 0.75, g) : 0.85);   // 0.85: the contrast of the dither style

    if (side > 0.0) {
        float al = side * 0.6 * clamp(max(g - 0.2, 0.0) * 1.25 + a * 0.5, 0.0, 1.0);
        gl_FragColor = panel(col, al);
        return;
    }
    float m = 1.0 - smoothstep(halfW, halfW + fade, abs(rp.x - ref.x * 0.5));
    col = mix(col, base, 0.8 * dim * m);
    gl_FragColor = vec4(mix(base, shaded(col, rp), vis), 1.0);
}`;

/* The shared helpers of the newer styles. Each of these has its own sliders
 * (STYLE_PARAMS), which arrive in the shader as kp[0], kp[1] and so on.
 * A field can also set: ink (0..1, darker than the background) and hot
 * (0..1, the accent goes to white). */
export const FRESH_HEAD = `
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float unit() { return min(ref.x, ref.y); }
// The position from an object at (x, y) of the pane, y up, turned by roll degrees.
vec2 obj(vec2 rp, float x, float y, float roll) {
    vec2 q = rot(radians(roll)) * ((rp - ref * vec2(x, y)) / unit());
    return vec2(q.x, -q.y);
}
// Small still stars that twinkle. q in units, u = units per canvas pixel.
float sky(vec2 q, float u, float amt) {
    float s = 0.0;
    for (int i = 0; i < 2; i++) {
        float n = i == 0 ? 34.0 : 17.0;
        vec2 c = floor(q * n), f = fract(q * n);
        float h = hash(c + float(i) * 17.3 + 0.5);
        if (h < amt * 0.5) {
            vec2 o = 0.15 + 0.7 * vec2(hash(c + 3.1), hash(c + 8.7));
            float b = pow(hash(c + 5.5), 3.0);
            s += (1.0 - smoothstep(0.5, 1.2 + 1.3 * b, length(f - o) / (n * u))) * (0.30 + 0.70 * b) * (0.8 + 0.2 * sin(t * 1.3 + 90.0 * h));
        }
    }
    return s;
}
// As fbm(), with a random number that stays good for large numbers.
float fbv(vec2 p) {
    float h = 0.0, a = 0.5;
    mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
    for (int i = 0; i < 4; i++) { h += a * vn(p); p = m * p; a *= 0.5; }
    return h / 0.9375;
}
// A thin line where d (in canvas pixels) is 0, w pixels wide.
float ln(float d, float w) { return 1.0 - smoothstep(0.5 * w, 0.5 * w + 1.0, abs(d)); }
float lw() { return dith > 0.5 ? 1.6 : max(1.0, ref.y / 900.0); }
`;

/* Helpers for the nebulae: fine gas and near stars. */
/* ---- Third set: nebulae (version 1.5.0) ---- */
export const NEB_HEAD = `
float fb6(vec2 p) {
    float h = 0.0, a = 0.5;
    mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
    for (int i = 0; i < 6; i++) { h += a * noise(p); p = m * p; a *= 0.5; }
    return h / 0.984;
}
// Near stars with a small cross of light. q in units of the pane.
float near(vec2 q, float amt) {
    float s = 0.0;
    vec2 c = floor(q * 3.2), f = fract(q * 3.2);
    for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
        vec2 k = vec2(float(i), float(j)), id = c + k;
        float h = hash(id + 16.5);
        if (h > 0.30 * amt) continue;
        vec2 o = (f - k - 0.15 - 0.7 * vec2(hash(id + 1.5), hash(id + 2.5))) / 3.2;
        float b = (0.30 + 0.70 * hash(id + 3.5)) * (0.9 + 0.1 * sin(t + 30.0 * h)), d = length(o);
        s += b * (exp(-d / 0.0028) + 0.30 * exp(-abs(o.x) / 0.0011) * exp(-abs(o.y) / 0.015) + 0.30 * exp(-abs(o.y) / 0.0011) * exp(-abs(o.x) / 0.015) + 0.05 * exp(-d / 0.02));
    }
    return s;
}
`;

/* 3D noise, for pictures on a ball. */
export const NOISE_3D = `
float n3(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    vec2 o = i.xy + i.z * vec2(37.0, 17.0), q = o + vec2(37.0, 17.0), e = vec2(1.0, 0.0);
    return mix(mix(mix(h3(o), h3(o + e), f.x), mix(h3(o + e.yx), h3(o + 1.0), f.x), f.y),
               mix(mix(h3(q), h3(q + e), f.x), mix(h3(q + e.yx), h3(q + 1.0), f.x), f.y), f.z);
}
float fb3(vec3 p) {
    float h = 0.0, am = 0.5;
    for (int i = 0; i < 5; i++) { h += am * n3(p); p = p * 2.03 + vec3(1.7, 9.2, 4.1); am *= 0.5; }
    return h / 0.96875;
}
`;
