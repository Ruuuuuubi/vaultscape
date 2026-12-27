/* Styles that look like a screen. */

/* Code rain: cascading vertical streams of crisp procedural micro-glyphs with
 * luminous leading heads and trailing phosphor decay. */
export const CODERAIN_FIELD = `
// Crisp 5x5 procedural matrix glyph inside cell uv (0..1).
float glyph(vec2 uv, float seed) {
    vec2 g5 = floor(uv * 5.0), f5 = fract(uv * 5.0);
    if (g5.x < 0.0 || g5.x > 4.0 || g5.y < 0.0 || g5.y > 4.0) return 0.0;
    // Symmetric + stroke-biased bit pattern so glyphs read like crisp katakana/hex.
    float symX = min(g5.x, 4.0 - g5.x);
    float bit = step(0.46, h3(vec2(symX + 7.0 * floor(seed * 97.0), g5.y + 13.0 * fract(seed * 31.0))));
    float stroke = step(0.35, h3(vec2(g5.x + 19.0 * floor(seed * 53.0), g5.y + 5.0)));
    float on = max(bit * 0.7, stroke) * step(0.14, f5.x) * step(f5.x, 0.86) * step(0.14, f5.y) * step(f5.y, 0.86);
    return on;
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q = rp / ref.y;
    float T = t * kp[1] * 0.7;
    g = 0.02; a = 0.0; ink = 0.55; hot = 0.0;
    float layers = floor(kp[5] + 0.5);
    for (int L = 0; L < 3; L++) {
        float fl = float(L); if (fl >= layers) break;
        float depth = mix(0.42, 1.0, layers > 1.5 ? fl / (layers - 1.0) : 1.0);
        float cols = kp[0] * mix(1.55, 0.85, fl / 2.0);
        vec2 cell = vec2(q.x * cols, q.y * cols * 0.72);
        vec2 ci = floor(cell), cf = fract(cell);
        float colId = mod(ci.x, 251.0) + 37.0 * fl;
        float hCol = h3(vec2(colId, 1.7));
        if (hCol > kp[3]) continue;
        float spd = (1.6 + 2.4 * h3(vec2(colId, 4.3))) * depth;
        float len = (8.0 + 18.0 * h3(vec2(colId, 9.1))) * kp[2];
        float head = mod(T * spd + 40.0 * hCol, 36.0 + len) - 4.0;
        float dist = head - ci.y;
        if (dist < 0.0 || dist > len) continue;
        float trail = pow(1.0 - dist / len, 1.85);
        float isHead = step(dist, 1.15);
        // Glyphs flip slowly as the stream descends.
        float tick = floor(T * (1.8 + 2.0 * hCol) + ci.y * 0.37);
        float seed = h3(vec2(colId, mod(ci.y + tick, 241.0)));
        vec2 guv = (cf - 0.14) / 0.72;
        float gl = glyph(guv, seed);
        float halo = kp[4] * 0.35 * exp(-dot(cf - 0.5, cf - 0.5) * 6.0) * (trail * 0.5 + isHead);
        float lum = (gl * (0.28 + 0.78 * trail + 0.45 * isHead) + halo) * depth;
        g += lum;
        a = max(a, clamp((gl * trail + halo * 1.4) * depth, 0.0, 1.0));
        hot = max(hot, gl * isHead * depth * 0.95 + 0.25 * halo * isHead);
        ink *= 1.0 - clamp(lum, 0.0, 1.0);
    }
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

/* Wireframe terrain: 3D perspective retro vector mountain flyover with crisp
 * glowing mesh lines receding toward the horizon. */
export const WIRETERRAIN_FIELD = `
float terrainH(vec2 p) {
    float valley = smoothstep(0.10, 1.70, abs(p.x));
    float h = fbv(p * 0.55 + vec2(3.1, 7.4)) * 0.7 + fbv(p * 1.4 + vec2(9.2, 1.7)) * 0.3;
    return (0.26 + 0.74 * valley) * pow(max(h - 0.22, 0.0), 1.35) * 1.35 * kp[1];
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / ref.y, wd = ref.x / ref.y;
    vec2 q = rp / ref.y;
    float H = kp[3], T = t * kp[2] * 0.045;
    float hzGlow = exp(-abs(q.y - H) * 9.0) * kp[4];
    g = 0.03 + 0.24 * hzGlow + sky(q, u, 0.35) * smoothstep(H, 0.05, q.y) * (1.0 - hzGlow);
    a = 0.65 * hzGlow;
    ink = 0.50 * (1.0 - hzGlow);
    hot = 0.14 * hzGlow * hzGlow;

    // Lines across the view, from near to far. They come towards us with the ground, and
    // a near hill hides what is behind it. Other lines join them, so a net lies on the hills.
    float N = floor(kp[0] + 0.5), x = q.x - 0.5 * wd, go = T * 0.85, dz = 5.0 * kp[5] / N, z0 = 0.0, y0 = 9.0;
    if (q.y > H - 0.30) for (int i = 0; i < 37; i++) {
        float fi = float(i); if (fi > N) break;
        float z = 0.22 + dz * (fi + 1.0) - mod(go, dz), scale = 0.42 / z, s = clamp((z - 0.22) / (5.0 * kp[5]), 0.0, 1.0), h = terrainH(vec2(x / scale, z + go)), sy = H + (0.58 - h) * scale;
        float w = lw() * u * mix(1.15, 0.65, s), fade = pow(1.0 - s, 0.75), d = abs(q.y - sy), line = (1.0 - smoothstep(w * 0.6, w * 0.6 + 1.2 * u, d)) * fade, gl = exp(-d / 0.007) * 0.16 * kp[4] * fade, tall = smoothstep(0.10, 0.75, h);
        float lum = line * (0.62 + 0.55 * tall) + gl;
        if (i > 0 && q.y > sy && q.y < y0) {
            // This pixel lies on the ground between two lines. Find how far away it is.
            float zz = 1.0 / mix(1.0 / z, 1.0 / z0, clamp((q.y - sy) / max(y0 - sy, 1e-4), 0.0, 1.0)), sc = 0.42 / zz, gx = abs(fract(x / sc * 3.6 + 0.5) - 0.5) / 3.6 * sc;
            lum += (1.0 - smoothstep(w * 0.5, w * 0.5 + 1.2 * u, gx)) * fade * (0.42 + 0.50 * tall) * smoothstep(2.0 * u, 9.0 * u, sc / 3.6);
            g = 0.02 + 0.10 * tall * fade; a = 0.9 * tall; hot = 0.0; ink = 0.62 * (1.0 - tall * fade) * (1.0 - 0.6 * s);
        }
        g += lum; a = max(a, clamp(1.4 * lum, 0.0, 1.0)); hot = max(hot, 0.45 * line * tall); ink *= 1.0 - clamp(lum, 0.0, 1.0);
        if (q.y > sy) break;
        z0 = z; y0 = sy;
    }
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

/* Orbital HUD: precision sci-fi holographic rings with counter-rotating
 * segmented arcs, degree tick marks and a sweeping scan sector. */
export const HUD_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q = obj(rp, kp[0], kp[1], 0.0) / max(kp[2], 0.08);
    float u = 1.0 / (max(kp[2], 0.08) * unit());
    float r = length(q), th = atan(q.y, q.x), T = t * kp[5] * 0.5;
    float w = lw() * u;
    float bg = exp(-r * 2.1) * 0.14;
    g = 0.02 + bg; a = 0.40 * bg; ink = 0.45 * (1.0 - bg); hot = 0.0;

    // Crosshair axes & outer degree tick ring.
    float crossL = max(ln(q.x / u, lw()), ln(q.y / u, lw())) * smoothstep(1.25, 0.95, r) * smoothstep(0.06, 0.16, r) * 0.28;
    float ticksN = floor(kp[4] + 0.5);
    float tickAng = abs(fract(th * ticksN / 6.28318 + 0.5) - 0.5) * 6.28318 / ticksN * r;
    float major = step(0.5, cos(th * ticksN * 0.25));
    float tickLen = mix(0.025, 0.052, major);
    float ticks = ln(tickAng / u, lw() * 0.85) * smoothstep(tickLen + u, tickLen, abs(r - 0.96));
    g += crossL + 0.62 * ticks; a = max(a, clamp(crossL * 1.4 + 0.75 * ticks, 0.0, 1.0));

    // Nested counter-rotating segmented holographic HUD arcs.
    float N = floor(kp[3] + 0.5);
    for (int i = 0; i < 8; i++) {
        float fi = float(i); if (fi >= N) break;
        float k = (fi + 0.8) / (N + 0.4);
        float R = 0.14 + 0.78 * k;
        float dir = mod(fi, 2.0) < 0.5 ? 1.0 : -1.0;
        float ang = th + dir * T * (0.12 + 0.20 * (1.0 - k)) + fi * 1.7;
        float segs = 2.0 + mod(fi * 3.0, 5.0);
        float segPh = fract(ang * segs / 6.28318);
        float gap = 0.18 + 0.24 * h3(vec2(fi, 3.2));
        float inSeg = smoothstep(gap, gap + 0.02, segPh) * smoothstep(1.0, 0.98, segPh);
        float thick = (mod(fi, 3.0) < 0.5 ? 0.022 : 0.005) + w;
        float dr = abs(r - R);
        float arc = smoothstep(thick + u, thick, dr) * inSeg;
        float thinRing = ln(dr / u, lw() * 0.7) * 0.28;
        float dash = mod(fi, 3.0) < 0.5 ? (0.45 + 0.55 * step(0.3, fract(ang * 24.0 / 6.28318))) : 1.0;
        g += 0.68 * arc * dash + thinRing;
        a = max(a, clamp(0.95 * arc + 0.5 * thinRing, 0.0, 1.0));
        hot = max(hot, 0.50 * arc * smoothstep(gap + 0.08, gap + 0.01, segPh));
    }

    // Sweeping holographic scan wedge.
    if (kp[6] > 0.01) {
        float sweep = mod(th - 0.55 * T + 6.28318, 6.28318);
        float wedge = exp(-sweep * 3.8) * step(r, 0.96) * kp[6] * 0.42;
        float lead = exp(-sweep * 55.0) * step(r, 0.96) * kp[6] * 0.85;
        g += wedge + lead; a = max(a, clamp(wedge * 1.6 + lead, 0.0, 1.0)); hot = max(hot, 0.65 * lead);
    }
    ink *= 1.0 - clamp(g * 1.4, 0.0, 1.0);
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

/* Isometric cubes: crisp 3D tumbling block lattice rising and sinking in a
 * meditative wave with sharp top, left and right lit faces. */
export const ISOCUBES_FIELD = `
float isoWave(vec2 id, float T) {
    vec2 p = id * 0.24 * kp[4];
    if (kp[5] > 0.5) {
        float r = length(p);
        return 0.5 + 0.5 * sin(r * 2.4 - T * 1.1);
    }
    return 0.5 + 0.35 * sin(p.x + T * 0.7) * cos(p.y - T * 0.55) + 0.15 * sin((p.x + p.y) * 1.3 + T);
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float sc = kp[0], u = sc / ref.y;
    vec2 q = (rp - 0.5 * ref) / ref.y * sc;
    float T = t * kp[2] * 0.7;
    // Hex-aligned isometric column grid.
    vec2 R = vec2(1.0, 1.7320508), H = 0.5 * R;
    vec2 A = mod(q, R) - H, B = mod(q - H, R) - H;
    vec2 v = dot(A, A) < dot(B, B) ? A : B;
    vec2 id = floor((q - v) * 2.0 + 0.5);

    // Offset y subtly by local wave height for breathing 3D relief.
    float w0 = isoWave(id, T);
    float lift = (w0 - 0.5) * 0.32 * kp[1];
    vec2 p = v + vec2(0.0, lift * 0.35);
    // Split hexagon into 3 crisp rhombic cube faces: top, left, right.
    float topFace = step(p.y, -abs(p.x) * 0.57735);
    float leftFace = (1.0 - topFace) * step(p.x, 0.0);
    float rightFace = (1.0 - topFace) * (1.0 - leftFace);
    // Distance to the 3 internal + outer edges of the isometric cube.
    vec2 aq = abs(p);
    float outerD = 0.5 - max(aq.x, dot(aq, vec2(0.5, 0.8660254)));
    float innerD = topFace > 0.5
        ? abs(p.y + abs(p.x) * 0.57735) * 0.866
        : min(abs(p.x), abs(p.y + abs(p.x) * 0.57735) * 0.866);
    float edgeD = min(max(outerD, 0.0), innerD);
    float bevel = smoothstep(0.035 * kp[3] + u, 0.005, edgeD) * kp[3];

    float faceLum = topFace * (0.48 + 0.44 * w0) + leftFace * (0.22 + 0.24 * w0) + rightFace * (0.09 + 0.14 * w0);
    g = clamp(faceLum + 0.24 * bevel * (0.4 + 0.6 * w0), 0.0, 1.0);
    a = clamp(topFace * smoothstep(peak - 0.30, peak + 0.25, w0) + leftFace * 0.38 * w0 + 0.55 * bevel, 0.0, 1.0);
    hot = topFace * 0.35 * smoothstep(0.75, 1.0, w0) + 0.30 * bevel * w0;
    ink = rightFace * 0.68 * (1.0 - 0.5 * w0) + leftFace * 0.25 * (1.0 - w0);
}
`;

/* Spectrum bars (Equalizer): ambient multi-band harmonic frequency bars with
 * floating peak-hold caps and glass floor reflection. */
export const EQUALIZER_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / ref.y;
    vec2 q = vec2(rp.x / ref.x, rp.y / ref.y);
    float T = t * kp[2] * 0.5;
    float H = 0.66, y0 = H - q.y;
    float refl = step(0.0, -y0);
    float ay = abs(y0) * mix(1.0, 1.65, refl);
    float N = floor(kp[0] + 0.5);
    float col = floor(q.x * N), f = fract(q.x * N);
    float nx = (col + 0.5) / N;

    // Smooth musical spectrum envelope (bass + mid + gentle treble harmonics).
    float env = 0.35 + 0.65 * sin(3.14159 * nx);
    float v = 0.42 * (0.5 + 0.5 * sin(nx * 9.0 - T * 1.5))
        + 0.34 * (0.5 + 0.5 * sin(nx * 21.0 + T * 2.3 + h3(vec2(col, 1.2)) * 6.28))
        + 0.24 * vn(vec2(col * 0.65, T * 0.9));
    float barH = (0.06 + 0.48 * env * v) * kp[1];
    float peakH = barH + 0.032 + 0.025 * (0.5 + 0.5 * sin(T * 1.2 + col * 1.7));

    float gap = 0.06 + 0.28 * kp[4];
    float inCol = smoothstep(gap, gap + 0.04, f) * smoothstep(1.0 - gap, 0.96 - gap, f);
    // Segmented LED bricks inside each bar.
    float segs = 22.0, sy = fract(ay * segs);
    float brick = smoothstep(0.12, 0.20, sy) * smoothstep(0.92, 0.84, sy);
    float inBar = inCol * smoothstep(barH + 2.0 * u, barH - 2.0 * u, ay) * brick;
    float inCap = inCol * smoothstep(0.011 + u, 0.004, abs(ay - peakH)) * (1.0 - refl);
    float glow = exp(-max(ay - barH, 0.0) * 14.0) * exp(-abs(f - 0.5) * 3.5) * kp[5] * 0.32;
    float dm = mix(1.0, 0.38 * kp[3] * exp(-ay * 5.0), refl);

    float level = clamp(ay / max(barH, 0.05), 0.0, 1.0);
    g = 0.025 + (0.68 * inBar * (0.45 + 0.55 * level) + 0.92 * inCap + glow) * dm;
    a = clamp((inBar * (0.55 + 0.45 * level) + inCap + glow * 1.5) * dm, 0.0, 1.0);
    hot = (0.55 * inBar * smoothstep(0.65, 1.0, level) + 0.85 * inCap) * dm;
    ink = 0.48 * (1.0 - clamp((inBar + glow) * dm, 0.0, 1.0));
    // Crisp horizon line.
    g += exp(-abs(y0) * 120.0) * 0.18;
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;
