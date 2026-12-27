/* Larger scenes, each drawn from a few simple parts. The time t is never
 * folded back: a fold makes the whole picture jump. */

/* Pine trees as dark shapes. */
import { SPRUCE } from "./solid";

const PINES = `
// One pine of size 1. d.y goes from the tip (0) down to the ground (1).
float pine(vec2 d, float b) {
    float w = (0.02 + 0.25 * d.y) * (0.60 + 0.40 * fract(d.y * 6.0 + 0.15));
    float leaf = smoothstep(b, -b, abs(d.x) - w) * step(0.0, d.y) * smoothstep(0.95 + b, 0.95 - b, d.y);
    return max(leaf, smoothstep(b, -b, abs(d.x) - 0.022) * step(0.5, d.y) * step(d.y, 1.06));
}
// A row of pines on the line ground. n: trees per unit, h: their height.
float pines(vec2 q, float ground, float n, float h, float sd, float u) {
    float o = 0.0, x = q.x * n, c = floor(x);
    for (int i = -1; i <= 1; i++) {
        float id = c + float(i), hh = h * (0.50 + 0.50 * h3(vec2(id, sd)));
        o = max(o, pine(vec2((x - id - 0.15 - 0.7 * h3(vec2(id, sd + 4.0))) / n, q.y - ground + hh) / hh, u / hh));
    }
    return o;
}
`;

/* A leaf, a fin or a petal: a lens from p, len long and wid wide. */
const LENS = `
float lens(vec2 d, vec2 p, float turn, float len, float wid, float b) {
    vec2 q = rot(-turn) * (d - p);
    float s = clamp(q.x / len, 0.0, 1.0);
    return smoothstep(b, -b, abs(q.y) - wid * 4.0 * s * (1.0 - s)) * step(0.0, q.x) * step(q.x, len);
}
`;

const TRAINWINDOW = PINES + `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / ref.y, wd = ref.x / ref.y;
    vec2 q = rp / ref.y;
    q.y += 0.0012 * sin(2.3 * t) + 0.0008 * sin(5.1 * t);   // the train moves a little on its springs
    vec2 md = q - vec2(kp[0] * wd, 0.24);
    float mt, ml = length(md), halo = exp(-3.4 * ml), disc = moonDisc(md, 0.060, u, mt);
    float cl = fbv(vec2(q.x * 1.3 + 0.012 * t, q.y * 4.5)), veil = smoothstep(0.42, 0.78, cl);
    g = 0.05 + 0.20 * smoothstep(0.0, 0.62, q.y) + 0.34 * halo + sky(q, u, 0.35 * kp[1]) * (1.0 - veil) * smoothstep(0.6, 0.2, q.y);
    a = 0.30 + 0.60 * halo; g += veil * (0.05 + 0.20 * halo);
    g = mix(g, 0.95 * mt, disc * (1.0 - 0.55 * veil)); hot = 0.75 * mt * disc * (1.0 - 0.55 * veil);

    // Four bands of land. The near ones go past faster.
    for (int i = 0; i < 4; i++) {
        float fi = float(i), f = fi / 3.0, v = 0.008 * pow(2.8, fi), x = q.x + v * t + 7.0 * fi;
        float top = 0.60 + 0.085 * fi - mix(0.18, 0.045, f) * (fbv(vec2(x * mix(1.2, 0.8, f), 2.0 + 5.0 * fi)) - 0.3);
        float d = q.y - top, m = smoothstep(-u, u * (1.0 + 3.0 * f), d);
        if (i == 1 || i == 2) m = max(m, pines(vec2(x, q.y), top + 0.012, mix(24.0, 13.0, fi - 1.0), mix(0.045, 0.10, fi - 1.0), 2.0 + fi, u * fi));
        float tone = mix(0.17, 0.02, sqrt(f)) + 0.11 * exp(-max(d, 0.0) * 16.0) * halo * (1.0 - f);
        g = mix(g, tone, m); a = mix(a, 0.40 * (1.0 - f), m); hot *= 1.0 - m; ink = mix(ink, 0.15 + 0.60 * f, m);
        // Mist in the low land between the bands.
        float mist = 0.13 * (1.0 - f) * smoothstep(0.02, 0.10, d) * fbv(vec2(x * 2.0, 3.0 * fi + q.y * 5.0));
        g += mist; ink *= 1.0 - 2.0 * mist;
        // Small houses with light in the windows.
        if (i < 3 && kp[2] > 0.01) {
            float n = mix(26.0, 9.0, fi / 2.0), id = floor(x * n), h = h3(vec2(id, 40.0 + fi));
            float town = smoothstep(0.50, 0.75, vn(vec2(x * 0.9, 60.0 + fi)));
            if (h < 0.62 * kp[2] * town) {
                float r = mix(0.0022, 0.0062, fi / 2.0), ly = top + mix(0.012, 0.042, h3(vec2(id, 9.0 + fi)));
                vec2 o = vec2((fract(x * n) - 0.2 - 0.6 * h3(vec2(id, 3.0))) / n, q.y - ly);
                float lit = smoothstep(r + u, r - u, max(abs(o.x), abs(o.y))) + 0.30 * exp(-length(o) / (2.2 * r));
                g += 0.85 * lit; a = max(a, 0.8 * lit); hot = max(hot, 0.5 * lit); c2 = max(c2, 0.9 * lit); ink *= 1.0 - min(1.0, lit);
            }
        }
    }
    // Poles with two wires that hang between them.
    float V = 0.20, X = q.x + V * t, sp = 1.55, c = fract(X / sp) - 0.5, bl = u + 0.004;
    float sag = 0.055 * (1.0 - 4.0 * c * c), wire = 0.0;
    for (int i = 0; i < 2; i++) wire = max(wire, 1.0 - smoothstep(0.6 * u, 2.2 * u, abs(q.y - 0.335 - 0.05 * float(i) - sag)));
    float e = (0.5 - abs(c)) * sp;
    float pole = smoothstep(0.0075 + bl, 0.0075 - bl, e) * smoothstep(0.285, 0.29, q.y);
    pole = max(pole, smoothstep(0.055 + bl, 0.055 - bl, e) * (smoothstep(0.0045 + u, 0.0045 - u, abs(q.y - 0.335)) + smoothstep(0.0045 + u, 0.0045 - u, abs(q.y - 0.385))));
    float line = max(0.75 * wire, pole) * kp[3];
    g = mix(g, 0.02, line); a *= 1.0 - line; hot *= 1.0 - line; c2 *= 1.0 - line; ink = mix(ink, 0.80, line);
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

/* The distance to the edge between two cells: the method of Inigo Quilez
 * (article "voronoi edges"), written again here. */
const DRIFTICE = `
vec2 floe(vec2 id) { return 0.5 + 0.36 * vec2(sin(0.05 * t + 6.283 * h3(id)), cos(0.042 * t + 6.283 * h3(id + 7.7))); }
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q = rp / ref.y * kp[0] + vec2(0.030, 0.012) * t;
    float u = kp[0] / ref.y;
    q += 0.085 * (vec2(fbv(q * 2.6), fbv(q * 2.6 + 9.1)) - 0.5) + 0.018 * (vec2(vn(q * 11.0), vn(q * 11.0 + 5.3)) - 0.5);
    vec2 n = floor(q), f = fract(q), mg = vec2(0.0), mr = vec2(0.0);
    float md = 9.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
        vec2 k = vec2(float(i), float(j)), r = k + floe(n + k) - f;
        float d = dot(r, r);
        if (d < md) { md = d; mr = r; mg = k; }
    }
    float e = 9.0;
    for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
        vec2 k = mg + vec2(float(i), float(j)), r = k + floe(n + k) - f;
        if (dot(mr - r, mr - r) > 1e-5) e = min(e, dot(0.5 * (mr + r), normalize(r - mr)));
    }
    vec2 id = n + mg;
    float h = h3(id + 3.1), gap = kp[1] * (0.03 + 0.24 * h * h);
    float d = e - gap, ice = smoothstep(-1.2 * u, 1.2 * u, d);
    // Water: dark, with ice below the surface close to each floe.
    float under = exp(min(d, 0.0) * 26.0) * kp[2];
    float swell = fbv(q * 3.0 + vec2(0.05, -0.03) * t);
    g = 0.03 + 0.05 * swell + 0.38 * under; a = 0.55 + 0.45 * under; ink = 0.62 * (1.0 - under);
    // Snow on the ice: soft light on small waves, an edge that catches the light, and a few cracks.
    vec2 sn = q * vec2(2.1, 3.4) + 11.0 * h; float s0 = 0.75 * vn(sn) + 0.25 * vn(sn * 2.7), s1 = 0.75 * vn(sn + vec2(0.16, 0.13)) + 0.25 * vn((sn + vec2(0.16, 0.13)) * 2.7);
    float tone = 0.36 + 0.22 * h + kp[3] * (0.26 * (s0 - s1) + 0.14 * (s0 - 0.5));
    float crack = (1.0 - smoothstep(0.004, 0.004 + 2.5 * u, abs(fbv(q * 1.9 + 31.0 * h) - 0.5))) * step(0.45, h);
    tone += 0.16 * smoothstep(0.035, 0.0, d) - 0.12 * crack;
    g = mix(g, tone, ice); a = mix(a, 0.30 + 0.35 * crack + 0.20 * smoothstep(0.06, 0.0, d), ice); ink *= 1.0 - ice;
    hot = 0.10 * ice * smoothstep(0.40, 0.75, tone);
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

const WATERFALL = PINES + SPRUCE + `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / ref.y, wd = ref.x / ref.y;
    vec2 q = rp / ref.y;
    float cx = kp[0] * wd, W = 0.115 * kp[1], top = 0.17, pool = 0.80;
    // The rock wall: vertical blocks with light on the edges.
    float lip = top + 0.035 * (fbv(vec2(q.x * 3.0, 2.0)) - 0.5) + 0.10 * smoothstep(0.1, 0.9, abs(q.x - cx)) * (fbv(vec2(q.x * 1.4, 8.0)) - 0.75);
    vec2 rw = q + 0.05 * vec2(fbv(q * 4.0) - 0.5, fbv(q * 4.0 + 7.0) - 0.5), k0 = vec2(rw.x * 13.0 + 0.9 * vn(vec2(rw.x * 9.0, 4.0)), 0.0); k0.y = rw.y * 4.2 + 2.6 * h3(vec2(floor(k0.x), 6.0)) + 0.5 * fract(k0.x); k0.x += 0.0;
    float kx = fract(k0.x), ky = fract(k0.y), blk = h3(floor(k0)), sd0 = q.x < cx ? kx : 1.0 - kx;       // blocks of rock: x runs towards the water
    float r0 = 0.45 + 0.35 * blk + 0.35 * smoothstep(0.55, 1.0, sd0) - 0.45 * smoothstep(0.88, 1.0, ky) - 0.30 * smoothstep(0.10, 0.0, min(kx, 1.0 - kx)) + 0.30 * smoothstep(0.16, 0.02, ky) + 0.9 * (fbv(q * vec2(38.0, 17.0)) - 0.5) + 0.7 * (fbv(q * vec2(9.0, 5.0) + 3.0) - 0.5);
    float mist0 = 0.5 + 0.5 * smoothstep(0.75, 0.2, abs(q.x - cx));
    g = 0.06 + 0.16 * smoothstep(0.45, 0.0, q.y) * mist0; a = 0.45;
    float back = pines(q, lip + 0.02, 9.0, 0.17, 5.0, u);
    g = mix(g, 0.05, back); ink = 0.45 * back;
    float rock = smoothstep(-u, u, q.y - lip);
    float nearW = exp(-pow2((q.x - cx) / (0.34 + 1.4 * W))), tone = 0.025 + max(r0, 0.0) * (0.06 + 0.34 * nearW * (0.55 + 0.6 * smoothstep(0.2, 0.8, q.y)));
    g = mix(g, tone, rock); a = mix(a, 0.35, rock); ink = mix(ink, 0.60 * (1.0 - smoothstep(0.04, 0.22, tone)), rock);

    // The water: threads that fall faster and faster, so the pattern gets longer on the way down.
    float dy = max(q.y - lip, 0.0), fall = sqrt(dy + 0.02);
    float edge = 0.030 * (fbv(vec2(q.y * 5.0, 3.0 + step(cx, q.x))) - 0.5) + 0.05 * dy;
    float x = (q.x - cx) / (W + edge), inW = smoothstep(1.06, 0.86, abs(x)) * rock;
    float s = 2.6 * fall - 0.55 * t;
    float th = 0.55 * vn(vec2(q.x * 95.0, s * 2.2)) + 0.45 * vn(vec2(q.x * 38.0 + 3.0, s * 1.4));
    float veil = 0.55 * vn(vec2(q.x * 21.0, s)) + 0.45 * vn(vec2(q.x * 9.0 + 7.0, 0.7 * s));
    float body = inW * smoothstep(0.12, 0.62, 0.55 * th + 0.62 * veil + 0.10 - 0.22 * smoothstep(0.55, 1.0, abs(x)));
    float lit = 0.40 + 0.85 * th * veil + 0.16 * exp(-dy * 18.0);
    g = mix(g, lit, body); a = mix(a, 0.72 - 0.35 * th, body); ink *= 1.0 - body; hot = 0.70 * body * smoothstep(0.30, 0.95, th * veil * 1.8);

    // The pool: rings from the fall and a soft reflection.
    float wy = q.y - pool, wet = smoothstep(-u, 2.0 * u, wy + 0.008 * sin(q.x * 9.0));
    float z = 0.10 / (max(wy, 0.0) + 0.05), rx = (q.x - cx) * (1.0 + 0.25 * z);
    float wave = vn(vec2(rx * 5.0, 7.0 * z + 0.55 * t)) * 0.6 + 0.4 * vn(vec2(rx * 13.0 + 4.0, 15.0 * z + 0.8 * t));
    float near2 = exp(-pow2((q.x - cx) / (2.3 * W + 0.55 * max(wy, 0.0) + 0.02)));
    float refl = near2 * smoothstep(0.30, 0.75, wave) * exp(-5.0 * max(wy, 0.0));
    g = mix(g, 0.045 + 0.10 * wave * near2 + 0.55 * refl, wet); a = mix(a, 0.70, wet); hot *= 1.0 - wet; ink = mix(ink, 0.50 * (1.0 - near2), wet);

    // Wet boulders in the pool, dark against the water, and tall trees at the sides.
    for (int i = 0; i < 9; i++) {
        float fi = float(i), sgn = i < 5 ? -1.0 : 1.0, k = i < 5 ? fi : fi - 5.0, sz = 0.030 + 0.050 * h3(vec2(fi, 3.0)) + 0.016 * k; vec2 c = vec2(cx + sgn * (0.10 + W + 0.115 * k + 0.05 * h3(vec2(fi, 8.0))), pool + 0.045 + 0.040 * k + 0.02 * h3(vec2(fi, 1.0)));
        vec2 d = (q - c) / vec2(1.45 * sz, 0.72 * sz); float wob = 0.22 * (fbv(q * 22.0 + 5.0 * fi) - 0.5), l = length(d) + wob, m = smoothstep(1.0 + u / sz, 1.0 - u / sz, l) * smoothstep(0.75, 0.55, d.y); if (m <= 0.0) continue;
        float rim2 = smoothstep(0.62, 0.98, l) * smoothstep(0.1, -0.7, d.y - 0.45 * sgn * -d.x) * exp(-1.6 * abs(q.x - cx)), G = 0.03 + 0.07 * fbv(q * 60.0) + 0.42 * rim2;
        g = mix(g, G, m); a = mix(a, 0.40, m); hot = mix(hot, 0.25 * rim2, m); ink = mix(ink, 0.70 * (1.0 - min(1.0, 2.2 * rim2)), m);
    }
    // Mist that rises where the water lands.
    vec2 m = vec2((q.x - cx) / (0.10 + 2.0 * W), (q.y - pool + 0.02) / 0.15);
    float fog = kp[2] * exp(-m.x * m.x - m.y * m.y * (m.y > 0.0 ? 5.0 : 0.7)) * (0.35 + 0.95 * fbv(vec2(q.x * 5.0 - 0.02 * t, q.y * 5.0 + 0.10 * t)));
    g = mix(g, 0.62, min(0.92, fog)); a = mix(a, 0.45, min(0.9, fog)); ink *= 1.0 - min(1.0, 1.4 * fog); hot *= 1.0 - 0.6 * min(1.0, fog);
    vec2 tr = max(spruces(vec2(q.x, q.y), 1.05, 2.6, 0.62, 3.0, u) * step(0.22 + W, abs(q.x - cx)), spruces(vec2(q.x + 0.11, q.y), 1.08, 4.4, 0.36, 8.0, u) * step(0.17 + W, abs(q.x - cx)));
    g = mix(g, 0.022, tr.x); a = mix(a, 0.3, tr.x); hot *= 1.0 - tr.x; ink = mix(ink, 0.80, tr.x);
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

const SAKURA = `
float seg(vec2 p, vec2 a0, vec2 b0, vec2 c0, float w0, float w1) {
    // A bent branch: the nearest of 7 straight parts. Below 0 is inside.
    float o = 9.0; vec2 la = a0;
    for (int i = 1; i <= 7; i++) {
        float s = float(i) / 7.0; vec2 n = mix(mix(a0, b0, s), mix(b0, c0, s), s), ab = n - la;
        float h = clamp(dot(p - la, ab) / dot(ab, ab), 0.0, 1.0);
        o = min(o, length(p - la - ab * h) - mix(w0, w1, s - (1.0 - h) / 7.0)); la = n;
    }
    return o;
}
float twig(vec2 p) {
    float d = seg(p, vec2(0.10, 0.02), vec2(-0.30, 0.02), vec2(-0.62, 0.20), 0.017, 0.0035);
    d = min(d, seg(p, vec2(-0.16, 0.045), vec2(-0.30, 0.18), vec2(-0.33, 0.33), 0.0085, 0.0022));
    d = min(d, seg(p, vec2(-0.30, 0.068), vec2(-0.48, 0.03), vec2(-0.72, 0.055), 0.0065, 0.0020));
    d = min(d, seg(p, vec2(0.04, 0.02), vec2(-0.02, 0.20), vec2(-0.13, 0.36), 0.0095, 0.0022));
    return min(d, seg(p, vec2(-0.235, 0.16), vec2(-0.29, 0.20), vec2(-0.42, 0.265), 0.0045, 0.0018));
}
// Five petals with a small cut in each. The petals lie over each other. 1 inside.
// c: the middle of the flower and its fine threads. The flower looks to the side by tilt.
float bloom(vec2 d, float r, float turn, float b, float tilt, out float c) {
    d = rot(turn * 1.7) * d; d.y /= tilt;
    float th = atan(d.y, d.x) + turn, l = length(d) / r, f = fract(th / 1.25664) - 0.5, k = abs(f) * 2.0;
    float edge = 0.60 + 0.40 * sqrt(max(1.0 - k * k * 1.05, 0.0)) - 0.12 * smoothstep(0.20, 0.0, k), m = smoothstep(edge + b, edge - b, l);
    // Each petal is a shallow bowl: light at its outer part, dark where the next one lies on it.
    float bowl = 0.42 + 0.58 * smoothstep(0.05, 0.85, l) - 0.34 * smoothstep(0.55, 1.0, k) * step(0.0, f) - 0.10 * smoothstep(0.75, 1.0, k), vein = 0.05 * sin(f * 46.0) * smoothstep(0.2, 0.6, l) * smoothstep(1.0, 0.7, l);
    float an = th * 15.0 / 6.28318, ray = abs(fract(an) - 0.5), len = 0.30 + 0.16 * h3(vec2(mod(floor(an), 15.0), 3.0)), wdt = max(0.10 / max(l * 6.0, 0.4), b * 0.5);
    c = max(0.55 * smoothstep(wdt, 0.3 * wdt, ray) * smoothstep(len, len - 0.05, l) * smoothstep(0.02, 0.10, l), smoothstep(0.055 + b, 0.02, length(vec2(l - len, ray * l * 0.42)))); c = max(c, exp(-l * l * 90.0)) * m;
    return m * clamp(bowl + vein, 0.06, 1.0);
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / ref.y, wd = ref.x / ref.y;
    vec2 q = rp / ref.y;
    float mt, ml = length(q - vec2(kp[0] * wd, 0.30)), halo = exp(-2.6 * ml), disc = moonDisc(q - vec2(kp[0] * wd, 0.30), 0.105, u, mt) * kp[1];
    float cl = smoothstep(0.35, 0.8, fbv(vec2(q.x * 0.9 + 0.010 * t, q.y * 3.2)));
    g = 0.04 + 0.12 * smoothstep(0.2, 1.0, q.y) + 0.30 * halo * kp[1] + 0.08 * cl * (0.4 + halo); a = 0.30 + 0.55 * halo;
    g = mix(g, 0.72 * mt, disc); a = mix(a, 0.40, disc); hot = 0.45 * mt * disc;

    // The branch comes from the upper right corner and moves a little in the wind.
    float S = 1.25 * kp[2];
    vec2 p = (q - vec2(wd, 0.015)) / S;
    float far = clamp(length(p), 0.0, 1.0);
    p += far * far * vec2(0.010 * sin(0.45 * t), 0.022 * sin(0.33 * t + 1.0) + 0.006 * sin(1.1 * t + 7.0 * p.x));
    float b = u / S, d = twig(p);
    float w = smoothstep(b, -b, d);
    float rim = w * smoothstep(-0.006, 0.0, d); g = mix(g, 0.30 + 0.20 * rim + 0.08 * vn(p * vec2(160.0, 60.0)), w); a = mix(a, 0.40, w); ink *= 1.0 - w; hot *= 1.0 - w;
    // Blossoms grow close to the branch, small ones first and large ones in front.
    if (d < 0.10) for (int L = 0; L < 3; L++) {
        float fl = float(L), n = L == 0 ? 34.0 : (L == 1 ? 26.0 : 19.0);
        vec2 s = p * n + 7.7 * fl, c = floor(s);
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
            vec2 id = c + vec2(float(i), float(j)), o = id + 0.15 + 0.7 * vec2(h3(id + fl), h3(id + 5.0 + fl));
            float h = h3(id + 9.3 + fl), at = twig((o - 7.7 * fl) / n);
            if (at > 0.030 || h > 0.62 * kp[3]) continue;
            float core, r = 0.44 + 0.24 * h3(id + 2.2);
            float m = bloom(s - o, r, 6.283 * h, n * b / r, 0.62 + 0.38 * h3(id + 7.7), core);
            if (m <= 0.0) continue;
            float in1 = smoothstep(0.0, 0.10, m), tone = (0.30 + 0.24 * fl) * (0.25 + 0.95 * m);
            g = mix(g, tone, in1); a = mix(a, 0.95 - 0.12 * fl, in1); ink *= 1.0 - in1; hot = mix(hot, (0.08 + 0.24 * fl) * m * m + 0.45 * core, in1);
        }
    }
    // Loose petals.
    for (int L = 0; L < 2; L++) {
        float fl = float(L), n = 5.5 - 2.3 * fl;
        vec2 s = vec2(q.x + 0.030 * t * (0.7 + 0.5 * fl) + 0.05 * sin(0.35 * t + 3.0 * q.y), q.y - 0.040 * t * (0.7 + 0.5 * fl)) * n + 3.1 * fl, c = floor(s);
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
            vec2 id = c + vec2(float(i), float(j)); float h = h3(id + 21.0 * fl);
            if (h > 0.42 * kp[4]) continue;
            vec2 e = rot(6.283 * h * 9.0 + 0.5 * t * (h - 0.2) * 3.0) * (s - id - 0.2 - 0.6 * vec2(h3(id + 1.3), h3(id + 4.4)));
            e.y /= 0.35 + 0.65 * abs(sin(0.7 * t * (0.6 + h) + 20.0 * h));
            float r = 0.055 + 0.018 * fl, l = length(vec2(e.x, e.y * (1.45 + 0.7 * e.x / r))) / r, bb = n * u / r + 0.05;
            float m = smoothstep(1.0 + bb, 1.0 - bb, l) * (0.55 + 0.45 * fl);
            g = mix(g, 0.62 + 0.12 * fl, m); a = mix(a, 0.90, m); hot = mix(hot, 0.22, m); ink *= 1.0 - m;
        }
    }
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

const LAVALAMP = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float wd = ref.x / ref.y;
    vec2 q = rp / ref.y;
    // The sum of round fields. Where it is above 1 there is wax, so two blobs melt together.
    float sum = 0.0, warm = 0.0; vec2 gr = vec2(0.0);
    for (int i = 0; i < 14; i++) {
        float fi = float(i); if (fi >= kp[0]) break;
        float h = h3(vec2(fi, 3.1)), h2 = h3(vec2(fi, 8.7)), w = 0.020 + 0.022 * h2;
        float r = kp[1] * (0.050 + 0.062 * h) * (1.0 + 0.10 * sin(0.23 * t + 9.0 * h));
        float s = sin(6.283 * h2 + w * 1.2 * t), y = 0.5 - 0.60 * (s * (1.5 - 0.5 * s * s));
        vec2 c = vec2(wd * (fi + 0.5 + 0.7 * (h - 0.5)) / max(floor(kp[0]), 1.0) + 0.045 * sin(0.09 * t + 20.0 * h), y);
        vec2 d = (q - c) * vec2(1.0, 0.86 + 0.14 * cos(6.283 * h2 + w * 1.2 * t));
        float dd = dot(d, d) + 0.22 * r * r, e = 1.22 * r * r / dd;
        sum += e; gr -= 2.0 * e * d / dd; warm += e * smoothstep(0.1, 1.0, y);
    }
    // The wax that rests at the bottom and at the top.
    float fb = exp((q.y - 1.02 - 0.018 * sin(3.0 * q.x + 0.12 * t)) * 11.0), ft = 0.5 * exp((-0.05 - q.y) * 13.0), fl = fb + ft;
    sum += fl; gr.y += 11.0 * fb - 13.0 * ft; warm = (warm + fl * q.y) / max(sum, 0.01);
    float aa = length(gr) / ref.y + 0.004, wax = smoothstep(1.0 - aa, 1.0 + aa, sum);
    float dep = 1.0 - 1.0 / max(sum, 1.0), rim = wax * exp(-5.0 * dep);
    vec2 nn = -gr / (length(gr) + 0.6);
    float lamp = exp(-1.7 * (1.0 - q.y));
    float halo = kp[2] * smoothstep(0.10, 1.0, sum) * (1.0 - wax);
    g = 0.035 + 0.13 * lamp * kp[2] + 0.20 * halo; a = 0.60 * lamp + 0.60 * halo; ink = 0.25 * (1.0 - lamp) * (1.0 - halo);
    // Light from the lamp below: the lower side of each blob is bright.
    float lit = 0.34 + 0.30 * warm + 0.20 * nn.y * rim + 0.16 * rim;
    g = mix(g, lit, wax); a = mix(a, 0.95, wax); ink *= 1.0 - wax;
    c2 = wax * smoothstep(0.75, 0.25, warm) * 0.9;
    hot = wax * (0.30 * smoothstep(0.55, 1.0, warm) * (0.5 + 0.5 * nn.y * rim) + 0.16 * rim * lamp);
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

const TEAHOUSE = LENS + `
// The shadow of bamboo on the paper. b: how soft it is.
float bamboo(vec2 q, float sd, float n, float b) {
    float o = 0.0, x = q.x * n, c = floor(x);
    for (int i = -1; i <= 1; i++) {
        float id = c + float(i), h = h3(vec2(id, sd));
        if (h > 0.72) continue;
        float up = 1.05 - q.y, lean = 0.05 * (h - 0.36) + 0.020 * sin(0.26 * t + 9.0 * h) + 0.006 * sin(0.9 * t + 5.0 * h);
        float cx = (id + 0.2 + 0.6 * h3(vec2(id, sd + 2.0))) / n + lean * up * up, w = 0.0095 * (0.7 + 0.8 * h);
        float dx = q.x - cx, node = fract(up * 4.3 + 7.0 * h);
        o = max(o, smoothstep(w + b, w - b, abs(dx)) * (1.0 - 0.45 * smoothstep(0.035, 0.0, abs(node - 0.5))));
        // A bunch of leaves at each joint.
        float lv = floor(up * 4.3 + 7.0 * h); vec2 e = vec2(dx, (node - 0.5) / 4.3);
        for (int k = 0; k < 4; k++) {
            float fk = float(k), r = h3(vec2(id + 3.0 * lv, sd + fk));
            if (r > 0.62) continue;
            float dir = r < 0.31 ? 1.0 : -1.0, an = 0.35 + 1.0 * h3(vec2(lv, id + fk)) + 0.10 * sin(0.7 * t + 9.0 * r + id);
            o = max(o, lens(vec2(e.x * dir, e.y), vec2(0.004, 0.0), an, 0.075 + 0.05 * r, 0.0068, b));
        }
    }
    return o;
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / ref.y, wd = ref.x / ref.y;
    vec2 q = rp / ref.y, c = q - vec2(0.5 * wd, 0.5);
    // The paper with its fibres, and a warm light behind it.
    float fib = 0.5 * fbv(q * vec2(9.0, 34.0)) + 0.5 * fbv(rot(0.9) * q * vec2(48.0, 11.0));
    float glow = exp(-1.5 * dot(c - vec2(0.42 * wd * (kp[0] * 2.0 - 1.0), -0.08), c - vec2(0.42 * wd * (kp[0] * 2.0 - 1.0), -0.08)));
    glow *= 0.97 + 0.03 * sin(0.7 * t) * sin(0.31 * t);
    g = 0.10 + 0.52 * glow + 0.09 * (fib - 0.5); a = 0.50 + 0.35 * glow; hot = 0.14 * glow * glow;
    // Shadows: a soft far row and a sharper near one.
    float sh = max(0.55 * bamboo(q + vec2(0.4, 0.0), 11.0, 4.3, 0.011), bamboo(q, 5.0, 2.5, 0.0035)) * kp[1];
    g *= 1.0 - 0.72 * sh; hot *= 1.0 - sh; ink = 0.20 * sh;
    // The wooden frame: thin bars, and wide posts between the doors.
    float dw = 0.60 / max(kp[2], 0.1), x = c.x / dw, dx = abs(fract(x) - 0.5);
    float bx = (0.5 - abs(fract(x * 3.0) - 0.5)) * dw / 3.0, by = (0.5 - abs(fract(q.y * 5.0 + 0.5) - 0.5)) / 5.0;
    float bar = max(smoothstep(0.0042 + u, 0.0042 - u, bx), smoothstep(0.0042 + u, 0.0042 - u, by));
    float post = smoothstep(0.019 + u, 0.019 - u, min(dx, 0.5) * dw), wood = max(bar, post);
    float grainW = 0.5 + 0.5 * vn(vec2(q.x * 260.0, q.y * 7.0));
    float edge = post * smoothstep(0.012, 0.019, dx * dw);
    g = mix(g, 0.045 + 0.035 * grainW + 0.16 * edge * glow, wood); a = mix(a, 0.30, wood); hot *= 1.0 - wood; ink = mix(ink, 0.62, wood);
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

export const SCENE_SHADERS: Record<string, string> = {
    trainwindow: TRAINWINDOW, driftice: DRIFTICE, waterfall: WATERFALL,
    sakura: SAKURA, lavalamp: LAVALAMP, teahouse: TEAHOUSE,
   
};
