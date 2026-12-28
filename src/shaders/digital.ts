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

/* Wireframe terrain (Plan B): elevated 3D ray-marched alpine S-valley with real
 * sculpted mountains on both sides, transverse cross-valley profile ribs,
 * and glowing topographic elevation contours fading cleanly into horizon mist. */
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

/* Precision vernier dial: monumental off-page optical dividing circle with
 * brushed stepped metal rings, two counter-gliding engraved vernier scales,
 * and a refined stationary hairline reading window (distinct from radar). */
export const HUD_FIELD = `
// Crisp engraved dial tick hierarchy along periodic coordinate ph:
// returns (anti-aliased line coverage, prominence [0.48 minor, 0.76 mid-5, 1.00 major-10]).
vec2 hudDialTicks(float ph, float arcPitch, float dFromSeam, float minorL, float midL, float majorL, float u, float w0) {
    float idx = floor(ph + 0.5);
    float dist = abs(ph - idx) * arcPitch;
    float isMid = step(abs(mod(idx + 0.5, 5.0) - 0.5), 0.15);
    float isMaj = step(abs(mod(idx + 0.5, 10.0) - 0.5), 0.15);
    float tLen = mix(mix(minorL, midL, isMid), majorL, isMaj);
    float inLen = smoothstep(0.0, 1.3 * u, dFromSeam) * smoothstep(tLen + 1.3 * u, tLen - 0.7 * u, dFromSeam);
    float tw = mix(mix(0.72, 0.96, isMid), 1.24, isMaj) * w0;
    float pitchFade = smoothstep(1.6 * u, 4.0 * u, arcPitch);
    float line = ln(dist / u, tw) * inLen * pitchFade;
    float prom = mix(mix(0.50, 0.78, isMid), 1.00, isMaj);
    return vec2(line, prom);
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / max(ref.y, 1.0), wd = ref.x / max(ref.y, 1.0);
    vec2 q = rp / max(ref.y, 1.0);
    float lightPage = step(0.5, dot(base, vec3(0.3333)));
    float w0 = lw();
    float T = t * kp[5] * 0.5;

    // Monumental dividing-engine dial entering gracefully from the right border (partly off-page).
    // Adapts smoothly on narrow portrait screens so the reading window and both scales stay cleanly framed.
    float R = clamp(kp[2], 0.12, 0.85) * mix(1.52, 2.02, smoothstep(0.55, 1.15, wd));
    float cxWide = (kp[0] + 0.28) * wd;
    float cxPort = kp[0] * wd + 0.62 * R;
    vec2 ctr = vec2(mix(cxPort, cxWide, smoothstep(0.55, 1.15, wd)), kp[1] + 0.03);
    vec2 dp = q - ctr;
    float r = length(dp);
    float rn = r / max(R, 0.08);
    float th = atan(dp.y, dp.x);
    // Angle relative to 9 o'clock (pi = pointing directly into the calm open left reading margin).
    float relTh = mod(th + 6.2831853, 6.2831853) - 3.14159265;

    // Calm dark matte studio ground (or crisp archival white drafting paper) with soft drop-shadow behind bezel.
    float dropShad = exp(-max(rn - 1.055, 0.0) * 18.0) * step(1.050, rn);
    float rimGlow = exp(-abs(rn - 1.055) * 9.0) * 0.075 * (0.40 + 0.60 * kp[6]);
    float sg = mix(0.022 + rimGlow, 0.008 + 0.026 * dropShad, lightPage);
    float sa = mix(0.26 * rimGlow, 0.0, lightPage);
    float sk = mix(0.42 + 0.30 * dropShad, 0.0, lightPage);
    float sh = 0.0, slamp = 0.0, sc2 = 0.0;

    // Tactile directional satin lathe-turned metal sheen rolling cleanly over the curved instrument rings.
    // Grazing top-left light source (relTh ~ +0.42) gives authentic sculptural metal volume!
    float sheenA = 0.5 + 0.5 * cos((relTh - 0.36) * 2.0);
    float sheenB = 0.5 + 0.5 * cos((relTh + 0.62) * 3.0);
    float sheen = 0.72 * sheenA + 0.28 * sheenB;
    float microTurn = 0.5 + 0.5 * sin(rn * 680.0);
    float fineGrain = 0.5 + 0.5 * vn(vec2(rn * 360.0, relTh * 24.0));
    float satin = 0.60 * microTurn + 0.40 * fineGrain;

    // Concentric machined ring zones:
    // - Outer fixed chamfered bezel: rn in [1.000, 1.055]
    // - Main graduated scale ring (glides clockwise): rn in [0.760, 1.000]
    // - Razor machined vernier seam: rn = 0.760
    // - Inner vernier scale ring (glides counter-clockwise): rn in [0.540, 0.760]
    // - Recessed stepped inner drum & sub-rings (kp[3]): rn < 0.540
    float inBody  = smoothstep(1.058 + u / R, 1.053 - u / R, rn);
    float inBezel = smoothstep(1.056, 1.050, rn) * smoothstep(0.997, 1.003, rn);
    float inMain  = smoothstep(1.002, 0.996, rn) * smoothstep(0.757, 0.763, rn);
    float inVern  = smoothstep(0.759, 0.753, rn) * smoothstep(0.537, 0.543, rn);
    float inDrum  = smoothstep(0.540, 0.534, rn);

    // Distinct brushed metal tones per ring so the two moving scales read as separate fitted metal parts!
    float bezelSlope = smoothstep(1.000, 1.055, rn);
    float vBezel = mix(0.14 + 0.16 * sheen * (0.55 + 0.45 * (1.0 - bezelSlope)) + 0.02 * satin,
                       0.12 + 0.07 * (1.0 - sheen) + 0.02 * bezelSlope, lightPage);
    float vMain  = mix(0.085 + 0.115 * sheen + 0.024 * satin,
                       0.048 + 0.042 * (1.0 - sheen) + 0.012 * satin, lightPage);
    float vVern  = mix(0.145 + 0.145 * sheen + 0.026 * satin,
                       0.098 + 0.056 * (1.0 - sheen) + 0.014 * satin, lightPage);
    float vDrum  = mix(0.055 + 0.075 * sheen * smoothstep(0.10, 0.54, rn) + 0.018 * satin,
                       0.032 + 0.030 * (1.0 - sheen), lightPage);

    float bodyVal = vBezel;
    bodyVal = mix(bodyVal, vMain, inMain);
    bodyVal = mix(bodyVal, vVern, inVern);
    bodyVal = mix(bodyVal, vDrum, inDrum);

    // Machined split grooves (recessed shadow + crisp micro-chamfer catch-light right beside each seam!).
    float gSeam  = exp(-abs(rn - 0.760) * R / (2.0 * u));
    float gInner = exp(-abs(rn - 0.540) * R / (2.0 * u));
    float gOuter = exp(-abs(rn - 1.000) * R / (1.8 * u));
    float grooves = clamp(gSeam * 0.96 + gInner * 0.74 + gOuter * 0.64, 0.0, 1.0);
    float chamferHi = (exp(-abs(rn - 0.755) * R / (1.6 * u)) * 0.45
                     + exp(-abs(rn - 1.053) * R / (2.0 * u)) * 0.62
                     + exp(-abs(rn - 0.536) * R / (1.6 * u)) * 0.36) * (0.50 + 0.50 * sheen);

    sg = mix(sg, mix(clamp(bodyVal * (1.0 - 0.78 * grooves) + 0.24 * chamferHi, 0.0, 0.92),
                     clamp(bodyVal + 0.24 * grooves, 0.0, 0.85), lightPage), inBody);
    sa = mix(sa, mix(0.24 * sheen * (1.0 - 0.7 * grooves) + 0.30 * chamferHi, 0.14 * grooves, lightPage), inBody);
    sk = mix(sk, mix(0.24 + 0.66 * grooves, 0.16 * grooves, lightPage), inBody);

    // Subtle stationary optical reading-window recess & focused illumination centered at 9 o'clock (NO radar sweep!).
    float winTh = 0.135;
    float inWin = smoothstep(winTh + 0.006, winTh - 0.004, abs(relTh))
                * smoothstep(0.535, 0.545, rn) * smoothstep(1.010, 0.998, rn);
    float winGlow = exp(-relTh * relTh * 28.0) * exp(-pow((rn - 0.765) / 0.20, 2.0)) * clamp(kp[6], 0.0, 1.5);
    sg += (winGlow * mix(0.16, 0.032, lightPage) + inWin * mix(0.035, 0.015, lightPage)) * inBody;
    sa = max(sa, winGlow * 0.42 * inBody);

    // --- TWO COUNTER-GLIDING ENGRAVED SCALES ---
    // Scale 1 (Main Scale, rn in [0.76..1.00]): glides smoothly clockwise.
    // Scale 2 (Vernier Scale, rn in [0.54..0.76]): glides smoothly counter-clockwise at real 10:9 vernier ratio!
    float marksN = max(floor(kp[4] + 0.5), 12.0) * 3.0; // 180 crisp graduations by default
    float vernMarksN = floor(marksN * (10.0 / 9.0) + 0.5);
    float mainShift = 0.036 * T;
    float vernShift = -0.024 * T;
    float mainPh = (th + mainShift) * marksN / 6.2831853;
    float vernPh = (th + vernShift) * vernMarksN / 6.2831853;

    // Main ticks extend outward from the shared mechanical seam rn = 0.760.
    vec2 tMain = hudDialTicks(mainPh, 6.2831853 * r / marksN, (rn - 0.760) * R, 0.044 * R, 0.078 * R, 0.122 * R, u, w0);
    // Fine secondary outer bezel index ticks hanging inward from rn = 1.000.
    vec2 tOuter = hudDialTicks(mainPh * 0.5, 6.2831853 * r / (marksN * 0.5), (1.000 - rn) * R, 0.018 * R, 0.034 * R, 0.052 * R, u, w0 * 0.85);
    // Vernier ticks extend inward from the shared mechanical seam rn = 0.760.
    vec2 tVern = hudDialTicks(vernPh, 6.2831853 * r / vernMarksN, (0.760 - rn) * R, 0.040 * R, 0.072 * R, 0.110 * R, u, w0);

    // Crisp concentric engraved ring circles + inner sub-scales governed by kp[3] ("Rings": 2..8).
    float ringLines = ln(abs(rn - 1.055) * R / u, w0 * 1.15) * 0.86
                    + ln(abs(rn - 1.000) * R / u, w0 * 0.90) * 0.72
                    + ln(abs(rn - 0.760) * R / u, w0 * 0.85) * 0.56
                    + ln(abs(rn - 0.540) * R / u, w0 * 0.98) * 0.72;

    float extraN = clamp(floor(kp[3] + 0.5), 2.0, 8.0);
    float innerTicks = 0.0;
    for (int i = 0; i < 6; i++) {
        float fi = float(i);
        if (fi >= extraN - 2.0) break;
        float frac = (fi + 1.0) / max(extraN - 1.0, 1.0);
        float rk = mix(0.485, 0.18, frac);
        ringLines += ln(abs(rn - rk) * R / u, w0 * 0.72) * mix(0.52, 0.28, frac);
        if (mod(fi, 2.0) < 0.5) {
            float subN = max(floor(marksN * 0.30 * rk + 0.5) * 2.0, 12.0);
            float subShift = (mod(fi, 4.0) < 1.5 ? 1.0 : -1.0) * 0.020 * T;
            vec2 tSub = hudDialTicks((th + subShift) * subN / 6.2831853, 6.2831853 * r / subN, (rk - rn) * R, 0.016 * R, 0.028 * R, 0.040 * R, u, w0 * 0.78);
            innerTicks = max(innerTicks, tSub.x * tSub.y * 0.62);
        }
    }

    // Refined stationary optical reading-window frame at 9 o'clock (thin machined arc rails + crisp window edges).
    float winSide = ln(abs(abs(relTh) - winTh) * r / u, w0 * 0.90)
                  * smoothstep(0.530, 0.542, rn) * smoothstep(1.012, 1.000, rn) * 0.72;
    float winArcs = (ln(abs(rn - 1.004) * R / u, w0 * 1.10) + ln(abs(rn - 0.538) * R / u, w0 * 1.10))
                  * smoothstep(winTh + 0.008, winTh - 0.002, abs(relTh)) * 0.76;

    // Delicate slender etched sighting hairline + tiny precision recessed bezel notch (replaces chunky cartoon triangle!).
    float yIdx = abs(dp.y);
    float leftSight = ln(yIdx / u, w0 * 0.68) * step(dp.x, 0.0)
                    * smoothstep(1.07 * R, 1.10 * R, r) * smoothstep(1.48 * R, 1.14 * R, r) * 0.38;
    // Ultra-crisp sighting wire spanning cleanly across the reading window & both scales.
    float readHair = ln(yIdx / u, w0 * 0.92) * step(dp.x, 0.0)
                   * smoothstep(0.525 * R, 0.540 * R, r) * smoothstep(1.062 * R, 1.048 * R, r);
    // Tiny, sleek precision needle notch tucked flush at the outer bezel edge (width ~ 0.018*R, slender & machined!).
    float notchX = -(dp.x + 1.055 * R); // positive just outside bezel
    float notch = smoothstep(0.0, 1.2 * u, notchX) * smoothstep(0.024 * R, 0.021 * R, notchX)
                * smoothstep(notchX * 0.34 + 1.2 * u, notchX * 0.34 - 0.8 * u, yIdx);

    // Combine engraved marks with gentle illumination boost inside the stationary optical reading window.
    float boost = 0.86 + 0.38 * winGlow;
    float marks = max(
        max(tMain.x * tMain.y * 0.98, tVern.x * tVern.y * 0.95),
        max(tOuter.x * tOuter.y * 0.66, innerTicks)
    ) * boost;
    float structLines = clamp(ringLines * (0.76 + 0.24 * sheen) + winSide + winArcs + leftSight, 0.0, 1.0);
    float engrave = clamp(max(marks, structLines), 0.0, 1.0);

    // Composite fine silver-etched ticks on dark satin metal / crisp dark-graphite rulings on white drafting paper.
    sg = mix(sg, mix(clamp(sg + 0.82 * engrave, 0.0, 0.97), clamp(sg + 0.80 * engrave, 0.0, 0.93), lightPage), engrave);
    sa = max(sa, engrave * mix(0.90, 0.55, lightPage));
    sh = max(sh, marks * mix(0.48, 0.60, lightPage) + chamferHi * (1.0 - lightPage) * 0.22);
    sk *= 1.0 - clamp(engrave * 0.88, 0.0, 0.88);

    // Razor hairline sighting wire & precision bezel needle (warm ruby/gold hairline highlight).
    float fid = clamp(max(readHair, notch), 0.0, 1.0);
    sg = mix(sg, mix(0.96, 0.18, lightPage), fid);
    sa = max(sa, fid * 0.96);
    slamp = max(slamp, fid * 0.94 * clamp(0.48 + 0.52 * kp[6], 0.35, 1.0));
    sh = max(sh, fid * (1.0 - lightPage) * 0.68);
    sk *= 1.0 - fid;

    g = clamp(sg, 0.0, 0.98);
    a = clamp(sa * mix(1.35, 0.6, peak), 0.0, 1.0);
    c2 = clamp(sc2 + winGlow * 0.32, 0.0, 0.55);
    hot = clamp(sh, 0.0, 0.86);
    ink = clamp(sk, 0.0, 0.92);
    lamp = clamp(slamp, 0.0, 0.94);
    wh = 0.90;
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
