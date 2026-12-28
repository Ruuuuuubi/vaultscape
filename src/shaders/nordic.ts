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

    /* Midnight sun: low Arctic sun skimming over a calm fjord flanked by layered
     * coastal headlands, backlit twilight stratus clouds and a perspective glitter sea. */
    midnightsun: `
float fjordRidge(float x, float seed) {
    float n1 = 1.0 - abs(2.0 * vn(vec2(x * 1.65 + seed, seed * 0.7)) - 1.0);
    float n2 = 1.0 - abs(2.0 * vn(vec2(x * 3.7 + seed * 1.9, 2.3)) - 1.0);
    float n3 = vn(vec2(x * 8.4 + seed * 3.1, 6.1));
    return n1 * n1 * 0.58 + n2 * n2 * 0.28 + n3 * 0.14;
}
void field(vec2 rp, vec2 p, float px, out float g, out float a) {
    float u = 1.0 / max(ref.y, 1.0), wd = ref.x / max(ref.y, 1.0);
    vec2 uv = rp / max(ref, vec2(1.0));
    vec2 q = vec2((uv.x - 0.5) * wd, 0.5 - uv.y);   // y up, origin center
    float lightPage = step(0.5, dot(base, vec3(0.3333)));
    float tm = t * kp[4] * 0.14;

    float hy = (kp[2] - 0.5) * 0.50;
    float xScale = mix(0.68, 1.0, smoothstep(0.45, 1.05, wd));
    vec2 sunC = vec2((kp[0] - 0.5) * wd * 0.86, hy + kp[1] * 0.165);
    float sunR = 0.088 * kp[5] * xScale;
    float yRel = q.y - hy;
    float isSea = smoothstep(u, -u, yRel);
    float wy = max(-yRel, 0.0);
    float ay = max(yRel, 0.0);

    float sd = length(q - sunC);
    float sunX = q.x - sunC.x;

    // Asymmetric layered Arctic fjord headlands (computed only in the low horizon band to stay fast).
    float farH = 0.0, nearH = 0.0;
    if (abs(yRel) < 0.16) {
        float chL = smoothstep(sunC.x - 0.14 * xScale, sunC.x - 0.52 * xScale, q.x);
        float chR = smoothstep(sunC.x + 0.10 * xScale, sunC.x + 0.44 * xScale, q.x);
        // Right headland rises higher into a quiet Arctic coastal ridge; left stays lower with a far skerry.
        farH = (0.046 * chL * (0.45 + 0.85 * fjordRidge(q.x * 1.45, 2.4))
              + 0.088 * chR * (0.42 + 0.90 * fjordRidge(q.x * 1.25, 9.1))) * smoothstep(0.0, 0.12, abs(sunX));
        float nearL = smoothstep(sunC.x - 0.24 * xScale, sunC.x - 0.68 * xScale, q.x) * (0.42 + 0.85 * fjordRidge(q.x * 2.2, 15.3));
        float nearR = smoothstep(sunC.x + 0.20 * xScale, sunC.x + 0.64 * xScale, q.x) * (0.42 + 0.92 * fjordRidge(q.x * 1.9, 21.7));
        float skerryL = 0.015 * exp(-pow2((q.x - (sunC.x - 0.26 * xScale)) / (0.048 * xScale))) * (0.65 + 0.35 * vn(vec2(q.x * 26.0, 3.1)));
        float skerryR = 0.012 * exp(-pow2((q.x - (sunC.x + 0.22 * xScale)) / (0.036 * xScale))) * (0.65 + 0.35 * vn(vec2(q.x * 30.0, 7.4)));
        nearH = max(0.034 * nearL + 0.056 * nearR, max(skerryL, skerryR));
    }
    float inFar = (1.0 - isSea) * smoothstep(farH + 1.5 * u, farH - 1.5 * u, ay) * step(0.0005, farH);
    float inNear = (1.0 - isSea) * smoothstep(nearH + 1.2 * u, nearH - 1.2 * u, ay) * step(0.0005, nearH);

    // Sky branch (evaluated only above the waterline).
    float skyG = 0.0, skyA = 0.0, skyC2 = 0.0, skyLamp = 0.0, skyHot = 0.0, skyInk = 0.0;
    if (isSea < 0.999) {
        // Atmospheric low-sun glow & quiet deep twilight upper sky (keeps 4-dots clean at edges).
        float horizGlow = exp(-ay * 7.2) * (0.12 + 0.44 * exp(-abs(sunX) * 1.25));
        float sunCorona = exp(-sd * 4.2) * 0.46 + exp(-sd * 12.0) * 0.38;

        // Perspective-foreshortened Arctic stratus & cirrus cloud bands with sunlit warm undersides.
        float clMask = 0.0, clLit = 0.0;
        if (kp[3] > 0.01) {
            float cz = 0.78 / (ay + 0.085);
            vec2 cp = vec2(q.x * cz * 0.24 + tm * 0.022, cz * 1.25);
            float c1 = fbv(cp + vec2(2.1, 3.4));
            float cUp = fbv(cp + vec2(2.1, 3.75));
            // Stretch into graceful layered Nordic stratus shelves across the mid-to-upper twilight sky.
            float band = smoothstep(0.46, 0.73, c1);
            float skyEnv = smoothstep(0.020, 0.095, ay) * smoothstep(0.56, 0.16, ay);
            clMask = clamp(band * skyEnv * min(kp[3], 1.4), 0.0, 1.0);
            // Warm backlit lower rims catching the midnight sun; darker twilight undersides away from it.
            float underEdge = clamp((c1 - cUp) * 3.8 + 0.42, 0.0, 1.0);
            float sunReach = exp(-sd * 2.2) * 0.88 + exp(-ay * 5.0) * 0.26;
            clLit = clMask * underEdge * sunReach;
        }

        // Midnight sun disc with soft solar limb darkening & warm horizon refraction.
        float rNorm = sd / max(sunR, 1e-4);
        float sunDisc = 1.0 - smoothstep(1.0 - 2.0 * u / max(sunR, 0.01), 1.0 + 2.0 * u / max(sunR, 0.01), rNorm);
        float limb = pow(max(1.0 - min(rNorm * rNorm, 0.999), 0.0), 0.24);
        float sunVis = sunDisc * (1.0 - max(inFar, inNear));

        float clDarkBody = clMask * (1.0 - 0.72 * clLit);
        float skyDarkG = 0.030 + horizGlow * 0.70 + sunCorona * 0.56 - clDarkBody * 0.14 + clLit * 0.52;
        float skyLightG = 0.006 + horizGlow * 0.11 + sunCorona * 0.09 + clDarkBody * 0.12 + clLit * 0.05;
        skyG = mix(max(skyDarkG, 0.020), skyLightG, lightPage);
        skyA = clamp(horizGlow * 0.85 + sunCorona * 0.80 + clLit * 0.92 + clDarkBody * 0.26, 0.0, 1.0);
        skyC2 = clamp(horizGlow * 0.62 + clLit * 0.75 + sunCorona * 0.48, 0.0, 0.85);
        skyLamp = clamp(pow(sunCorona, 1.25) * mix(0.52, 0.36, lightPage) + clLit * mix(0.68, 0.38, lightPage) + pow(horizGlow, 1.35) * mix(0.32, 0.18, lightPage), 0.0, 0.92);
        skyHot = (1.0 - lightPage) * clamp(sunCorona * 0.30 + clLit * 0.20, 0.0, 0.58);
        skyInk = mix(clamp(0.34 * smoothstep(0.10, 0.46, ay) * (1.0 - sunCorona) + clDarkBody * 0.36, 0.0, 0.62),
                     clamp(clDarkBody * 0.18, 0.0, 0.24), lightPage);

        // Composite sun disc behind coastal headlands.
        skyG = mix(skyG, mix(0.84 + 0.12 * limb, 0.12, lightPage), sunVis);
        skyLamp = mix(skyLamp, mix(0.76 + 0.22 * limb, 0.88 + 0.10 * limb, lightPage), sunVis);
        skyHot = mix(skyHot, (1.0 - lightPage) * (0.66 + 0.30 * limb), sunVis);
        skyInk *= 1.0 - sunVis;

        // Composite far misty coastal ridge then darker foreground promontory with subtle warm rim light.
        float farRim = smoothstep(0.012, 0.0, abs(ay - farH)) * exp(-abs(sunX) * 1.4) * 0.20;
        skyG = mix(skyG, mix(0.088 + 0.11 * exp(-abs(sunX) * 1.3) + farRim, 0.24, lightPage), inFar);
        skyA = mix(skyA, mix(0.40, 0.26, lightPage), inFar);
        skyLamp *= 1.0 - inFar * 0.76;
        skyHot *= 1.0 - inFar;
        skyInk = mix(skyInk, mix(0.58, 0.34, lightPage), inFar);

        float nearRim = smoothstep(0.007, 0.0, abs(ay - nearH)) * exp(-abs(sunX) * 1.2) * 0.16;
        skyG = mix(skyG, mix(0.036 + nearRim, 0.44, lightPage), inNear);
        skyA = mix(skyA, mix(0.22, 0.20, lightPage), inNear);
        skyLamp = mix(skyLamp, nearRim * 0.75, inNear);
        skyHot *= 1.0 - inNear;
        skyInk = mix(skyInk, mix(0.86, 0.54, lightPage), inNear);
    }

    // Perspective Arctic fjord water with organically broken horizontal wave facets (no straight stripes!).
    float seaG = 0.0, seaA = 0.0, seaC2 = 0.0, seaLamp = 0.0, seaHot = 0.0, seaInk = 0.0;
    if (isSea > 0.001) {
        // Extended perspective reach so gentle ripples continue naturally deep into the foreground.
        float zSea = 0.24 / (wy + 0.022);
        float wx = q.x * zSea;
        float nyq = smoothstep(10.5, 1.8, zSea);
        // Fast multi-scale directional wave height & analytical fore-aft + cross-wave slopes (uses vn, zero heavy fbv!).
        vec2 p1 = vec2(wx * 1.15 + 0.25 * zSea, zSea * 2.25 + tm * 0.42);
        vec2 p2 = vec2(wx * 2.65 - 0.35 * zSea + 3.7, zSea * 5.20 - tm * 0.58);
        vec2 p3 = vec2(wx * 5.40 + 7.1, zSea * 10.5 + tm * 0.75);
        float eZ = 0.14, eX = 0.18;
        float h0 = 0.52 * vn(p1) + 0.33 * vn(p2) + 0.15 * nyq * vn(p3);
        float hZ = 0.52 * vn(p1 + vec2(0.0, eZ)) + 0.33 * vn(p2 + vec2(0.0, eZ * 1.6)) + 0.15 * nyq * vn(p3 + vec2(0.0, eZ * 2.4));
        float hX = 0.52 * vn(p1 + vec2(eX, 0.0)) + 0.33 * vn(p2 + vec2(eX * 1.6, 0.0)) + 0.15 * nyq * vn(p3 + vec2(eX * 2.2, 0.0));
        float slopeZ = (hZ - h0) / eZ;
        float slopeX = (hX - h0) / eX;

        // Cross-wave ripple breakup so solar reflections shimmer as natural broken water facets, never straight bars.
        float facetBreak = 0.38 + 0.62 * smoothstep(0.24, 0.78, vn(vec2(wx * 2.2 + slopeX * 0.6, zSea * 2.6 + tm * 0.30)));
        float fres = mix(0.22, 0.85, pow(clamp(1.0 - wy * 1.85, 0.0, 1.0), 2.1));
        float refSunX = sunX + slopeX * (0.045 + 0.095 * wy);
        float refY = wy + slopeZ * (0.025 + 0.055 * wy);
        float reflLand = smoothstep(nearH + 0.022, nearH - 0.012, max(refY, 0.0)) * step(0.001, nearH) * 0.55;

        // Authentic Cox-Munk glitter corridor widening organically toward the foreground.
        float pathW = sunR * 0.70 + wy * 0.34;
        float inPath = exp(-pow2(refSunX / max(pathW, 0.036)));
        float sunElev = clamp((sunC.y - hy) * 1.35, 0.05, 0.50);
        // Tighter grazing highlight near horizon, softer sparkling wave backs further down.
        float glint = inPath * exp(-pow2((slopeZ - sunElev * 0.42) / (0.14 + 0.24 * wy))) * facetBreak * smoothstep(0.66, 0.0, wy);
        float spark = inPath * pow(clamp(exp(-pow2((slopeZ - sunElev * 0.55) / (0.09 + 0.14 * wy))) * facetBreak, 0.0, 1.0), 2.2) * smoothstep(0.56, 0.0, wy);
        float sheen = exp(-pow2(sunX / max(sunR * 1.25 + wy * 0.52, 0.055))) * exp(-wy * 3.4) * (0.45 + 0.55 * facetBreak);

        // Subtle calm distant waterline sheen & gentle dark ripple texture across the outer fjord.
        float waterHorizon = exp(-wy * 22.0) * 0.22 * (0.45 + 0.55 * exp(-abs(sunX) * 1.3));
        float outerRipple = (0.024 + 0.036 * h0) * fres * (1.0 - 0.48 * reflLand);

        float seaDarkG = 0.022 + outerRipple + waterHorizon + sheen * 0.26 + glint * 0.58 + spark * 0.44;
        float seaLightG = 0.012 + waterHorizon * 0.18 + reflLand * 0.12 * exp(-wy * 7.5) + sheen * 0.10 + glint * 0.16;
        seaG = mix(seaDarkG, seaLightG, lightPage);
        seaA = clamp(fres * 0.42 + sheen * 0.78 + glint * 0.85, 0.0, 1.0);
        seaC2 = clamp(sheen * 0.62 + waterHorizon * 0.50, 0.0, 0.80);
        seaLamp = clamp(sheen * mix(0.50, 0.42, lightPage) + glint * mix(0.76, 0.84, lightPage) + spark * mix(0.32, 0.30, lightPage) + waterHorizon * 0.28, 0.0, 0.96);
        seaHot = (1.0 - lightPage) * clamp(spark * 0.78 + glint * 0.24, 0.0, 0.84);
        seaInk = mix(clamp((0.36 + 0.36 * reflLand + 0.24 * wy) * (1.0 - min(1.0, sheen * 1.1 + glint * 1.5)), 0.0, 0.82),
                     clamp(reflLand * 0.22 * exp(-wy * 6.5), 0.0, 0.28), lightPage);
    }

    // Whisper-fine luminous horizon kiss strictly across the open sea gap.
    float hSeam = exp(-abs(yRel) * 240.0) * (0.14 + 0.18 * exp(-abs(sunX) * 1.8)) * (1.0 - max(inFar, inNear));

    g = clamp(mix(skyG, seaG, isSea) + hSeam * (1.0 - 0.72 * lightPage), 0.0, 0.96);
    a = clamp(mix(skyA, seaA, isSea) * mix(1.35, 0.6, peak), 0.0, 1.0);
    c2 = clamp(mix(skyC2, seaC2, isSea), 0.0, 0.85);
    lamp = clamp(mix(skyLamp, seaLamp, isSea) + hSeam * 0.45, 0.0, 0.98);
    hot = clamp(mix(skyHot, seaHot, isSea), 0.0, 0.88);
    ink = clamp(mix(skyInk, seaInk, isSea), 0.0, 0.86);
    wh = 0.86;
}`,

    /* Bamboo grove: three depths of 3D cylindrical culms with sculpted joints,
     * drooping leaf clusters on slender twigs, and drifting mist with diagonal sunbeams. */
    bamboogrove: `
// One curved, gently drooping slender lanceolate bamboo blade from origin along angle ang.
// Returns x: crisp blade silhouette, y: lit upper-edge sheen so overlapping blades separate cleanly.
vec2 bamLeaf(vec2 p, float ang, float len, float wid, float droop, float b) {
    vec2 r = rot(-ang) * p;
    if (r.x < -b || r.x > len + b) return vec2(0.0);
    float s = clamp(r.x / len, 0.0, 1.0);
    float yCurve = droop * s * s * len;
    // True slender tapered bamboo blade: swift base flare, long graceful needle tip.
    float w = wid * pow(max(s, 0.001), 0.45) * pow(max(1.0 - s, 0.001), 0.92) * 2.45;
    float dy = r.y - yCurve;
    float m = smoothstep(b, -b, abs(dy) - w) * smoothstep(-b, 2.0 * b, r.x) * smoothstep(len + b, len - 2.0 * b, r.x);
    // Subtle sunlit upper-edge / midrib highlight along each leaf.
    float sheen = smoothstep(w, -w * 0.4, dy) * (0.45 + 0.55 * smoothstep(0.10, 0.75, s));
    return vec2(m, m * sheen);
}
// Thin arching bamboo twig with a grouped spray of 5 slender drooping leaves.
// dir: +1 right, -1 left. Returns x: solid silhouette, y: sunlit leaf translucency/sheen.
vec2 twigCluster(vec2 p, float dir, float sc, float sd, float sway, float b) {
    vec2 q = vec2(p.x * dir, p.y) / sc;
    if (q.x < -0.02 || q.x > 0.30 || q.y < -0.18 || q.y > 0.24) return vec2(0.0);
    float tb = b / sc;
    float twLen = 0.095 + 0.045 * h3(vec2(sd, 1.3));
    float twSlope = -0.38 - 0.22 * h3(vec2(sd, 2.9)) + sway * 0.14;
    float tx = clamp(q.x / twLen, 0.0, 1.0);
    float ty = twSlope * q.x + 0.024 * tx * tx;
    float twig = smoothstep(0.0018 + tb, 0.0004, abs(q.y - ty)) * step(0.0, q.x) * smoothstep(twLen + tb, twLen - tb, q.x);
    float leaves = 0.0, trans = 0.0;
    // Graceful fan of 5 slender, individually angled drooping bamboo leaves.
    for (int k = 0; k < 5; k++) {
        float fk = float(k);
        float h1 = h3(vec2(sd + fk * 3.7, 5.1)), h2 = h3(vec2(sd + fk * 5.3, 8.9));
        float at = 0.32 + 0.68 * (fk / 4.0);
        vec2 root = vec2(at * twLen, twSlope * (at * twLen) + 0.024 * at * at);
        float la = mix(-0.34, 1.08, fk / 4.0) + 0.18 * (h1 - 0.5) + sway * (0.18 + 0.08 * h2);
        float lLen = (0.088 + 0.046 * h2) * (k == 1 || k == 2 || k == 3 ? 1.12 : 0.86);
        float lWid = 0.0054 + 0.0022 * h1;
        float droop = 0.22 + 0.14 * h2;
        vec2 lf = bamLeaf(q - root, la, lLen, lWid, droop, tb);
        if (lf.x > 0.001) {
            // Layer each leaf cleanly so lit upper blades read crisply over darker lower blades!
            trans = mix(trans, lf.y * (0.45 + 0.55 * (1.0 - fk / 4.0)), lf.x);
            leaves = max(leaves, lf.x);
        }
    }
    return vec2(max(twig * 0.94, leaves), trans);
}
void field(vec2 rp, vec2 p, float px, out float g, out float a) {
    float u = 1.0 / ref.y, wd = ref.x / ref.y;
    vec2 q = rp / ref.y;
    float T = t * kp[1];
    float mistK = kp[2], rayK = kp[3], leafK = kp[4], edgeK = kp[5];

    // Morning grove backdrop: luminous soft haze in the distance + diagonal sunbeams from upper-right.
    float bgMist = (0.42 + 0.58 * fbv(vec2(q.x * 1.45 + 0.014 * T, q.y * 1.8))) * mistK;
    float beamCoord = q.x * 0.84 - q.y * 0.54;
    float rayN = 0.56 * vn(vec2(beamCoord * 3.6 + 0.022 * T, 1.7)) + 0.44 * vn(vec2(beamCoord * 8.2 - 0.015 * T, 5.3));
    float rays = pow(clamp(rayN, 0.0, 1.0), 2.1) * smoothstep(1.15, 0.02, q.y) * smoothstep(-0.15, 0.45, q.x / max(wd, 0.3)) * rayK;

    // Restrained background luminance so far misty stalks read clearly AND light mode stays clean.
    float sg = 0.032 + 0.14 * bgMist * smoothstep(-0.05, 0.95, q.y) + 0.22 * rays;
    float sa = 0.34 * bgMist + 0.65 * rays;
    float sk = 0.24 * (1.0 - min(1.0, bgMist * 0.65 + rays * 0.95));
    float sh = 0.08 * rays * rays;
    float sc2 = 0.45 * rays;

    // Three depth layers of bamboo culms with atmospheric mist and sunbeams layered BETWEEN them.
    for (int L = 0; L < 3; L++) {
        float fl = float(L), dep = fl * 0.5;   // 0.0 far, 0.5 mid, 1.0 near
        float density = mix(8.2, 3.2, dep) * (0.55 + 0.82 * kp[0]);
        float shOff = fl * 4.37;
        float sx = q.x * density + shOff;
        float cid = floor(sx);
        float layerBlur = u * mix(2.0, 1.0, dep);

        // Check neighbor cells (-1..1) so leaning culms and arching twig sprays never clip!
        for (int i = -1; i <= 1; i++) {
            float id = cid + float(i);
            float h1 = h3(vec2(id, fl * 13.7 + 2.1));
            float h2 = h3(vec2(id, fl * 7.3 + 5.9));
            float h3v = h3(vec2(id, fl * 19.1 + 9.4));
            // Subtract shOff cleanly to get true world x position of this stalk!
            float xCell = (id - shOff + 0.20 + 0.60 * h2) / density;
            float distMid = abs(xCell / max(wd, 0.3) - 0.5) * 2.0;   // 0 center, 1 side edges
            // Keep foreground stalks framing left/right sides so the note column in the middle stays calm.
            float prob = L == 0 ? 0.64 : (L == 1 ? mix(0.28, 0.72, smoothstep(0.18, 0.70, distMid)) : mix(0.08, 0.74, smoothstep(0.36, 0.74, distMid)));
            if (h1 > prob) continue;

            // Natural culm curvature + slow graceful breeze sway (~16-22s period).
            float up = 1.05 - q.y;
            float sway = 0.022 * sin(0.34 * T * (0.75 + 0.4 * h3v) + id * 1.9 + fl) + 0.007 * sin(0.78 * T + id * 3.7);
            float bow = 0.052 * (h3v - 0.5) * up + 0.026 * (h2 - 0.5) * up * up;
            float cx = xCell + bow + sway * up * up * mix(0.45, 1.0, dep);
            float dx = q.x - cx;

            // Culm radius tapers slightly upward and grows clearly from far -> mid -> near.
            float baseW = mix(0.0072, 0.027, dep * dep * 0.55 + dep * 0.45) * (0.74 + 0.52 * h3v);
            float w = baseW * (1.0 - 0.14 * clamp(up, 0.0, 1.0));
            if (abs(dx) > w + 0.28 * mix(0.45, 1.0, dep)) continue;

            // Segmented bamboo nodes (joints) staggered uniquely per stalk.
            float nodeFreq = mix(5.6, 2.8, dep) * (0.86 + 0.28 * h2);
            float nCoord = up * nodeFreq + h1 * 7.3;
            float nId = floor(nCoord), nF = fract(nCoord) - 0.5;
            // Subtle organic outward flare right at each bamboo joint ridge (+9%).
            float nodeFlare = exp(-pow2(nF / 0.055));
            float wEff = w * (1.0 + 0.095 * nodeFlare);

            // Real 3D cylindrical culm shading lit from the upper-right sunbeams!
            float stalk = smoothstep(wEff + layerBlur, wEff - layerBlur, abs(dx));
            if (stalk > 0.001) {
                float nx = clamp(dx / max(wEff, 1e-4), -1.0, 1.0);
                float nz = sqrt(max(1.0 - nx * nx, 0.02));
                // Strong directional cylinder shading: dark left shadow, curved lit right body, bright sunlit grazing rim.
                float diff = clamp(nx * 0.84 + nz * 0.48, 0.0, 1.0);
                float rimR = pow(clamp(nx, 0.0, 1.0), 2.2) * (0.48 + 0.62 * rays) * edgeK;
                float rimL = pow(clamp(-nx, 0.0, 1.0), 3.0) * 0.18 * mistK;
                float fibre = 0.90 + 0.20 * vn(vec2(nx * 11.0 + id * 3.0, q.y * 5.0));
                // Authentic double-ring bamboo joint: crisp dark crease below bright pale nodal ridge + sheath powder.
                float nodeCrease = exp(-pow2((nF + 0.016) / 0.017));
                float nodeLip = exp(-pow2((nF - 0.022) / 0.022)) * (0.48 + 0.65 * diff);
                float powder = smoothstep(0.0, -0.04, nF) * smoothstep(-0.22, -0.04, nF) * 0.16;

                float darkCore = mix(0.14 + 0.12 * bgMist, 0.025, dep);
                float litSide = mix(0.28 + 0.14 * bgMist, 0.44 + 0.22 * rays, dep);
                float culmG = (mix(darkCore, litSide, pow(diff, 1.45)) + 0.36 * rimR + rimL + 0.22 * nodeLip + powder) * fibre;
                culmG *= 1.0 - 0.55 * nodeCrease;
                // Atmospheric perspective: far layer dissolves softly into haze, foreground stays crisp & sculptural.
                float fogAmt = mix(0.55, 0.04, dep) * mistK + 0.30 * mistK * exp(-pow2((q.y - 0.96) / 0.24)) * (1.0 - 0.60 * dep);
                float fogTone = 0.12 + 0.14 * bgMist + 0.18 * rays;
                culmG = mix(culmG, fogTone, clamp(fogAmt, 0.0, 0.78));

                float culmInk = mix(0.20, 0.86, dep) * (1.0 - 0.76 * diff) * (1.0 - 0.70 * fogAmt) + 0.32 * nodeCrease * dep;
                float culmA = mix(0.36, 0.64, dep) + 0.40 * rimR;
                float culmH = (0.42 * rimR * (0.45 + 0.55 * rays) + 0.22 * nodeLip * edgeK) * (0.35 + 0.65 * dep);

                sg = mix(sg, culmG, stalk * mix(0.76, 0.99, dep));
                sa = mix(sa, culmA, stalk * mix(0.60, 0.92, dep));
                sk = mix(sk, clamp(culmInk, 0.0, 0.90), stalk * mix(0.65, 0.98, dep));
                sh = mix(sh, culmH, stalk);
                sc2 = mix(sc2, 0.72 * rimR + 0.28 * rays, stalk * 0.65);
            }

            // Grouped slender leaves sprouting on thin arching twigs at joints.
            // Check both the current node cell and the one above (kn = 0..1) so drooping sprays NEVER clip!
            if (leafK > 0.02) for (int kn = 0; kn <= 1; kn++) {
                float curNId = nId + float(kn);
                float curNF = nF - float(kn);
                float nodeSeed = h3(vec2(id * 11.3 + curNId * 7.1, fl * 23.0 + 3.1));
                float jY = q.y + curNF / nodeFreq;
                float heightBias = smoothstep(0.98, 0.08, jY);
                float leafProb = (0.30 + 0.48 * heightBias) * min(leafK, 1.35);
                if (nodeSeed < leafProb) {
                    float sideDir = mod(curNId + id, 2.0) < 0.5 ? 1.0 : -1.0;
                    vec2 jp = vec2(dx - sideDir * w * 0.82, q.y - jY);
                    float lScale = mix(0.56, 1.12, dep) * (0.82 + 0.36 * h3(vec2(id, curNId + 19.0)));
                    float lSway = sin(0.46 * T + id * 2.1 + curNId) * 0.65 + sin(0.95 * T + curNId * 4.0) * 0.25;
                    vec2 tw = twigCluster(jp, sideDir, lScale, id * 5.7 + curNId * 13.1 + fl * 41.0, lSway, layerBlur);
                    if (tw.x > 0.001) {
                        float fogL = mix(0.54, 0.04, dep) * mistK;
                        float backlit = tw.y * (0.34 + 0.78 * rays) * (0.45 + 0.55 * edgeK);
                        float lfG = mix(mix(0.14, 0.042, dep) + 0.34 * backlit, 0.13 + 0.14 * bgMist, fogL);
                        float lfInk = mix(0.24, 0.82, dep) * (1.0 - 0.68 * backlit) * (1.0 - fogL);
                        float lfA = mix(0.38, 0.64, dep) + 0.36 * backlit;
                        float lfH = 0.28 * backlit * dep;
                        float darkMode = 1.0 - step(0.5, dot(base, vec3(0.3333)));
                        float nearDark = darkMode * (L == 2 ? 1.0 : (L == 1 ? 0.68 : 0.0));
                        if (nearDark > 0.001) {
                            float leafLit = tw.y * (0.62 + 0.55 * rays) * (0.55 + 0.45 * edgeK);
                            lfG = mix(lfG, mix(0.24 + 0.46 * leafLit, 0.16 + 0.16 * bgMist, fogL), nearDark);
                            lfInk = mix(lfInk, 0.10 * (1.0 - tw.y) * (1.0 - fogL), nearDark);
                            lfA = mix(lfA, 0.68 + 0.28 * leafLit, nearDark);
                            lfH = mix(lfH, (0.14 + 0.32 * leafLit) * dep, nearDark);
                            sc2 = mix(sc2, (0.25 + 0.45 * rays) * tw.y, tw.x * nearDark * 0.55);
                        }
                        sg = mix(sg, lfG, tw.x * mix(0.72, 0.96, dep));
                        sa = mix(sa, lfA, tw.x * 0.82);
                        sk = mix(sk, lfInk, tw.x * mix(0.62, 0.94, dep));
                        sh = mix(sh, lfH, tw.x);
                    }
                }
            }
        }

        // Layer volumetric morning mist & diagonal sunbeams BETWEEN the three depth planes!
        if (L == 0) {
            float mVeil0 = (0.28 + 0.36 * vn(vec2(q.x * 2.1 - 0.02 * T, q.y * 2.6))) * mistK;
            float beam0 = rays * 0.30;
            sg = mix(sg, 0.16 + 0.18 * bgMist, clamp(mVeil0 * 0.44, 0.0, 0.48)) + beam0;
            sa = max(sa, 0.50 * beam0 + 0.26 * mVeil0);
            sk *= 1.0 - clamp(mVeil0 * 0.48 + beam0 * 1.4, 0.0, 0.72);
            sh = max(sh, 0.18 * beam0 * edgeK);
            sc2 = max(sc2, 0.68 * beam0);
        } else if (L == 1) {
            float lowFog = exp(-pow2((q.y - 0.92) / 0.28)) * (0.45 + 0.55 * vn(vec2(q.x * 2.4 + 0.025 * T, q.y * 4.0))) * mistK;
            float beam1 = rays * 0.15;
            sg = mix(sg, 0.18 + 0.14 * bgMist, clamp(lowFog * 0.50, 0.0, 0.48)) + beam1;
            sk *= 1.0 - clamp(lowFog * 0.58 + beam1 * 1.2, 0.0, 0.70);
            sc2 = max(sc2, 0.58 * beam1);
        }
    }

    g = clamp(sg, 0.0, 0.95);
    a = clamp(sa * mix(1.35, 0.6, peak), 0.0, 1.0);
    c2 = clamp(sc2, 0.0, 0.90);
    hot = clamp(sh, 0.0, 0.65);
    ink = clamp(sk, 0.0, 0.90);
    wh = 0.82;
}`,
};
