import { CURTAINS } from "./solid";

/* The north: mountains at the sea, the midnight sun and a bamboo grove. */

export const NORDIC_SHADERS: Record<string, string> = {
    /* Steep island peaks with snow, a calm sea and cabins on the shore. The
     * land is a real surface, so the light falls on it from the moon side. */
    lofoten: CURTAINS + `
float ridge(vec2 p) { float r = 1.0 - abs(2.0 * vn(p) - 1.0); return r * r; }
// The height of the land. o: how many layers of detail.
float land(vec2 p, int o) {
    float env = smoothstep(2.2, 3.4, p.y + 0.5 * abs(p.x - 0.35)) * smoothstep(8.6, 6.0, p.y) * (0.42 + 0.58 * smoothstep(0.15, 1.25, abs(p.x - 0.20 - 0.10 * (p.y - 3.0))));
    if (env < 0.01) return -0.05;
    vec2 q = p * 0.78 + vec2(4.7, 1.3); float h = 0.0, am = 0.62, w = 1.0; mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
    for (int i = 0; i < 7; i++) { if (i >= o) break; float n = ridge(q) * w; h += am * n; w = clamp(1.7 * n, 0.0, 1.0); q = m * q + 1.7; am *= 0.40; }
    return (0.62 * h * h + 0.52 * h) * env * kp[0] - 0.045;
}
void field(vec2 rp, vec2 p, float px, out float g, out float a) {
    float u = 1.0 / ref.y; vec2 q = vec2((rp.x - 0.5 * ref.x) / ref.y, 0.5 - rp.y / ref.y);
    float wl = -0.08 + (kp[1] - 0.5) * 0.24, y = q.y - wl, sea = step(y, 0.0), dy = abs(y);
    // Below the waterline we follow the mirrored ray. Small waves move it.
    vec2 v = vec2(q.x, dy);
    if (sea > 0.5) { float z = 0.055 / (dy + 0.012), w1 = vn(vec2(q.x * z * 7.0, z * 9.0 + 0.35 * t)) - 0.5, w2 = vn(vec2(q.x * z * 19.0 + 4.0, z * 23.0 - 0.5 * t)) - 0.5; v.y += kp[3] * (0.055 * w1 + 0.030 * w2) * smoothstep(0.0, 0.10, dy); v.x += 0.014 * kp[3] * w2; v.y = max(v.y, 0.0005); }
    // Sky.
    vec2 cu = curtains(vec2(v.x + 0.9, 0.56 - v.y), 0.40); float au = kp[4] * 1.35 * cu.x, glow = exp(-v.y * 5.0);
    float st = sky(vec2(v.x, v.y) + 3.0, u, kp[5] * 0.8) * (1.0 - sea) * smoothstep(0.02, 0.2, v.y);
    g = 0.05 + 0.16 * glow + 0.80 * (1.0 - exp(-1.3 * au)) + 0.75 * st; a = min(1.0, 0.45 * glow + 1.3 * au); hot = 0.45 * st + 0.18 * min(1.0, cu.x * kp[4]); ink = 0.35 * smoothstep(0.1, 0.5, v.y) * (1.0 - min(1.0, 2.0 * au));
    // Land.
    vec3 rd = normalize(vec3(v.x, v.y, 1.25)), ro = vec3(0.0, 0.04, 0.0); float s = 2.1, ok = 0.0, ds = 0.0, h = 0.0;
    for (int i = 0; i < 110; i++) { vec3 P = ro + rd * s; h = P.y - land(P.xz, 5); if (h < 0.0004 * s) { ok = 1.0; break; } ds = max(0.006 * s, 0.26 * h); s += ds; if (s > 8.4 || P.y > 1.15) break; }
    if (ok > 0.5) {
        // Go back to the exact place where the ray meets the land.
        float lo = s - ds, hi = s; for (int i = 0; i < 6; i++) { float m = 0.5 * (lo + hi); vec3 P = ro + rd * m; if (P.y < land(P.xz, 5)) hi = m; else lo = m; } s = hi; vec3 P = ro + rd * s; float e = 0.0045 * s; float h0 = land(P.xz, 7);
        vec3 n = normalize(vec3(h0 - land(P.xz + vec2(e, 0.0), 7), e, h0 - land(P.xz + vec2(0.0, e), 7)));
        vec3 L = normalize(vec3(-0.75, 0.55, -0.35)); float dif = max(dot(n, L), 0.0), far = smoothstep(2.8, 7.5, s);
        float lvl = P.y / max(kp[0], 0.3), snow = smoothstep(0.50, 0.72, n.y + 0.30 * smoothstep(0.05, 0.55, lvl) + 0.22 * (fbv(P.xz * 9.0) - 0.5)) * smoothstep(0.03, 0.14, lvl);
        float rock = 0.030 + 0.13 * dif * (0.6 + 0.8 * fbv(P.xz * 24.0)), G = mix(rock, 0.13 + 0.62 * dif + 0.05 * n.y, snow);
        G += 0.10 * kp[4] * snow * n.y; float mist = far * 0.55 + 0.30 * exp(-lvl * 16.0) * far;
        g = mix(G, 0.10 + 0.14 * glow, mist); a = mix(0.22 + 0.30 * snow, 0.5, mist); ink = 0.80 * (1.0 - smoothstep(0.03, 0.22, g)) * (1.0 - mist); hot = 0.30 * snow * dif;
    }
    if (sea > 0.5) { float fr = 0.72 - 0.42 * smoothstep(0.0, 0.42, dy); g = g * fr + 0.015; ink = max(ink * 0.8, 0.30 * smoothstep(0.0, 0.4, dy)); hot *= 0.5; }
    g += 0.06 * exp(-dy * 260.0);
    // Cabins on the shore, with their light on the water.
    if (kp[2] > 0.02) for (int i = 0; i < 9; i++) {
        float fi = float(i), cx = -0.62 + 0.155 * fi + 0.07 * (h3(vec2(fi, 2.0)) - 0.5), up2 = 0.0045 + 0.010 * h3(vec2(fi, 5.0)); if (abs(cx - 0.12) < 0.10) continue;
        vec2 d = vec2(q.x - cx, y - up2); float ho = max(abs(d.x) - 0.0062, abs(d.y - 0.001) - 0.0042), roof = max(abs(d.x) * 0.75 + (d.y - 0.0052) - 0.0052, -(d.y - 0.004)), bd = smoothstep(u, -u, min(ho, roof));
        float win = smoothstep(u, -0.5 * u, max(abs(abs(d.x) - 0.0028) - 0.0012, abs(d.y - 0.0008) - 0.0016)), tw = 0.9 + 0.1 * sin(0.9 * t + 3.7 * fi), gl = exp(-length(d * vec2(1.0, 1.2)) * 95.0);
        g = mix(g, 0.05, bd); ink = mix(ink, 0.7, bd); lamp = max(lamp, kp[2] * tw * max(0.80 * win, 0.34 * gl));
        if (sea > 0.5) { float wob = 0.012 * kp[3] * (vn(vec2(dy * 190.0, 0.9 * t + 7.0 * fi)) - 0.5) * smoothstep(0.0, 0.08, dy), rf = exp(-pow2((q.x - cx + wob) / (0.0032 + 0.020 * dy))) * exp(-dy * 13.0) * (0.35 + 0.65 * vn(vec2(q.x * 30.0, dy * 260.0 - 0.8 * t))); lamp = max(lamp, 0.55 * kp[2] * tw * rf); }
    }
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0); wh = 0.85;
}`,

    /* Midnight sun: colossal glowing Arctic amber sun skimming low over rippling
     * fjord waters, casting a radiant golden specular bridge beneath pastel clouds. */
    midnightsun: `
void field(vec2 rp, vec2 p, float px, out float g, out float a) {
    float u = 1.0 / unit();
    vec2 uv = rp / max(ref, vec2(1.0));
    vec2 q = vec2((uv.x - 0.5) * ref.x / max(ref.y, 1.0), 0.5 - uv.y);
    float tm = t * kp[4];
    float hy = (kp[2] - 0.5) * 0.5;
    vec2 sunC = vec2((kp[0] - 0.5) * ref.x / max(ref.y, 1.0) * 0.9, hy + kp[1] * 0.16);
    float sunR = 0.105 * kp[5];
    float sd = length(q - sunC);
    float above = step(hy, q.y);

    // Rich high-latitude pastel sky glow & wispy Arctic clouds
    float sunDisc = (1.0 - smoothstep(sunR - u * 1.5, sunR + u * 1.5, sd)) * above;
    float sunHalo = exp(-sd * 2.2) * 0.62 + exp(-sd * 6.0) * 0.36;
    float horizGlow = exp(-abs(q.y - hy) * 5.2) * 0.42;
    float cl = smoothstep(0.42, 0.80, fbv(vec2(q.x * 1.8 + tm * 0.025, q.y * 5.8 + 1.2))) * kp[3] * smoothstep(hy, hy + 0.32, q.y);

    // Distant low Arctic fjord islands flanking the sun
    float islH = hy + (0.045 * exp(-pow2((q.x + 0.56) * 3.0)) + 0.055 * exp(-pow2((q.x - 0.60) * 2.8)))
               * (0.6 + 0.4 * fbv(vec2(q.x * 10.0, 3.0)));
    float inIsl = above * smoothstep(islH + 0.004, islH - 0.004, q.y);

    // Shimmering molten solar reflection path across rippling Arctic fjord water
    float wy = max(0.0, hy - q.y);
    float wWave = fbv(vec2(q.x * 14.0, 0.45 / (wy + 0.045) - tm * 0.55));
    float sparkle = pow(clamp(0.5 + 0.5 * sin(q.x * 38.0 + wWave * 9.0 + tm * 1.2) * cos(1.6 / (wy + 0.05) - tm * 1.6), 0.0, 1.0), 3.0);
    float pathW = sunR * 0.85 + wy * 0.52;
    float path = exp(-pow2((q.x - sunC.x) / max(pathW, 0.04))) * (0.42 + 0.88 * sparkle) * smoothstep(0.55, 0.0, wy);
    float sea = (0.07 + 0.16 * horizGlow + path * 0.92 + 0.08 * wWave * exp(-wy * 3.0));

    float skyVal = 0.07 + horizGlow + sunHalo * 0.72 + cl * (0.28 + 0.48 * sunHalo) + sunDisc * 0.92;
    skyVal = mix(skyVal, 0.06 + 0.10 * sunHalo, inIsl);

    g = clamp(above > 0.5 ? skyVal : sea, 0.0, 1.0);
    a = clamp(horizGlow * 0.9 + sunHalo + cl * 0.75 + (1.0 - above) * path * 1.1, 0.0, 1.0);
    c2 = clamp(sunHalo * 0.75 + cl * 0.65 + (1.0 - above) * path * 0.85, 0.0, 1.0);
    hot = clamp((sunDisc * 0.95 + (1.0 - above) * path * sparkle * 0.88 + exp(-sd * 10.0) * 0.55) * (1.0 - inIsl), 0.0, 1.0);
    ink = clamp(inIsl * 0.85 + (1.0 - above) * (1.0 - path) * 0.35, 0.0, 0.88);
    wh = 0.86;
}`,

    /* Bamboo grove: towering layered bamboo stalks swaying gently in
     * misty morning air with soft diagonal sun shafts filtering between leaves. */
    bamboogrove: `
void field(vec2 rp, vec2 p, float px, out float g, out float a) {
    vec2 uv = rp / max(ref, vec2(1.0));
    vec2 q = vec2((uv.x - 0.5) * ref.x / max(ref.y, 1.0), 0.5 - uv.y);
    float tm = t * kp[1];
    // Soft misty sunlit grove clearing + volumetric diagonal sunbeams
    float mist = (0.35 + 0.65 * fbv(vec2(q.x * 2.0 + tm * 0.025, q.y * 2.5))) * kp[2];
    float beamX = q.x * 0.9 + q.y * 0.45;
    float rays = pow(clamp(0.55 * vn(vec2(beamX * 4.5 + tm * 0.03, 1.4)) + 0.45 * vn(vec2(beamX * 9.5 - tm * 0.02, 5.1)), 0.0, 1.0), 2.1)
               * exp(-max(0.0, 0.45 - q.y) * 1.1) * kp[3];
    float scene = 0.06 + mist * 0.24 + rays * 0.58;
    float acc = mist * 0.55 + rays * 0.95;
    float inkV = 0.20, rimAll = 0.0;

    // 3 depth layers of segmented bamboo culms with horizontal nodes and slender swaying leaves
    for (int L = 0; L < 3; L++) {
        float fl = float(L), dep = fl / 2.0;   // 0 far misty, 2 near crisp dark
        float count = mix(10.0, 5.0, dep) * (0.65 + 0.7 * kp[0]);
        float sx = (q.x + 2.0) * count + fl * 3.7;
        float id = floor(sx), fx = fract(sx) - 0.5;
        float h = hash(vec2(id, fl * 13.7 + 2.1));
        if (h < 0.72) {
            float sway = 0.14 * sin(tm * (0.45 - 0.08 * fl) + id * 1.7) * (q.y + 0.55) * (q.y + 0.55);
            float tilt = (hash(vec2(id, fl * 7.3 + 5.1)) - 0.5) * 0.22 * (q.y + 0.5);
            float dx = fx - sway - tilt;
            float w = mix(0.075, 0.13, dep) * (0.8 + 0.4 * hash(vec2(id, 9.1)));
            // Segmented culm body with subtle cylindrical shading & bright node rings
            float stalk = 1.0 - smoothstep(w * 0.85, w + 0.015, abs(dx));
            float nodeY = fract((q.y + 0.5) * mix(5.5, 3.2, dep) + h * 4.0);
            float nodeRing = exp(-pow2((nodeY - 0.5) * 28.0)) * stalk;
            float cyl = 0.5 + 0.5 * clamp(dx / max(w, 0.01), -1.0, 1.0);
            float litEdge = pow(cyl, 2.5) * (0.4 + 0.6 * rays) * stalk;
            // Slender paired bamboo leaves sprouting near nodes
            float leaf = 0.0;
            if (kp[4] > 0.02) {
                float sideS = mod(floor((q.y + 0.5) * mix(5.5, 3.2, dep) + h * 4.0) + id, 2.0) < 0.5 ? 1.0 : -1.0;
                vec2 lp = rot(sideS * 0.55 + 0.12 * sin(tm * 0.8 + id)) * vec2((dx - sideS * w) / count, (nodeY - 0.5) / mix(5.5, 3.2, dep));
                lp.x -= sideS * 0.045;
                float lw0 = 0.008 * (1.0 - clamp(abs(lp.x) / 0.055, 0.0, 1.0));
                leaf = (1.0 - smoothstep(lw0, lw0 + 0.003, abs(lp.y))) * step(abs(lp.x), 0.055) * kp[4];
            }
            float m = max(stalk, leaf * 0.85);
            float shade = mix(0.24 + mist * 0.18, 0.055, dep) + litEdge * 0.36 + nodeRing * 0.14;
            scene = mix(scene, shade, m * mix(0.65, 0.94, dep));
            acc = mix(acc, 0.45 + litEdge * 0.85, m * mix(0.5, 0.85, dep));
            rimAll = max(rimAll, litEdge * dep);
            inkV = mix(inkV, mix(0.25, 0.86, dep) * (1.0 - litEdge), m);
        }
    }
    g = clamp(scene + rays * 0.22, 0.0, 1.0);
    a = clamp(acc + rays * 0.45, 0.0, 1.0);
    c2 = clamp(rays * 0.85 + rimAll * 0.7, 0.0, 1.0);
    hot = clamp((rays * 0.45 + rimAll * 0.55) * kp[5], 0.0, 1.0);
    ink = clamp(inkV, 0.0, 0.90);
    wh = 0.80;
}`,
};
