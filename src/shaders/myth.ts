/* Signs, gates and rings in the sky. */

export const MYTH_SHADERS: Record<string, string> = {
    /* Old sea map: copperplate portolan nautical chart with Round 1 faceted compass rose,
     * two unmistakably clear tones for land and sea in dark & light, crisp coastline with
     * three thinner parallel coast-following sea contour lines, and vast open sea. */
    ancientmap: `
// Smooth continental height field (low frequency -> few large landmasses + vast open sea).
float mapElev(vec2 p, float det, out float smoothH) {
    vec2 w1 = vec2(fbv(p * 0.72 + vec2(3.1, 1.7)), fbv(p * 0.72 + vec2(8.7, 5.4))) - 0.5;
    vec2 pw = p + (0.44 + 0.12 * det) * w1;
    // Two broad octaves give sweeping organic continents & bays without speckly archipelagos.
    float macro = 0.72 * fbv(pw) + 0.28 * fbv(pw * 1.65 + vec2(5.2, 3.8));
    smoothH = macro;
    // Crisp coastal headlands & coves (controlled by kp[5] Detail).
    float bay = (fbv(pw * 3.1 + vec2(11.3, 4.9)) - 0.5) * (0.048 + 0.072 * det);
    float cove = (vn(pw * 7.8 + vec2(2.7, 9.1)) - 0.5) * (0.010 + 0.018 * det);
    return macro + bay + cove;
}

void field(vec2 rp, vec2 p, float px, out float g, out float a) {
    float u = 1.0 / unit(), w = lw();
    float lightPage = step(0.5, dot(base, vec3(0.3333)));
    vec2 q = obj(rp, kp[0], kp[1], 0.0);
    float r = length(q), ang = atan(q.y, q.x + 1e-6);
    float T = t;

    // Gentle cartographic drift across vast open ocean & framing continents.
    vec2 pageP = obj(rp, 0.5, 0.5, 0.0);
    float det = clamp(kp[5], 0.0, 1.0);
    float mScale = 1.12 + det * 0.26;
    // Curated starting chart frame: compass sits cleanly in open sea while large landmasses frame the borders!
    vec2 mp = pageP * mScale + vec2(T * 0.0014 + 3.55, -T * 0.0008 + 3.35);
    float eps = max(u * mScale * 1.4, 0.0022);

    float s0, sx, sy;
    float h = mapElev(mp, det, s0);
    float hx = mapElev(mp + vec2(eps, 0.0), det, sx);
    float hy = mapElev(mp + vec2(0.0, eps), det, sy);
    float gradH = max(length(vec2(hx - h, hy - h)) / eps, 0.09);
    float gradS = max(length(vec2(sx - s0, sy - s0)) / eps, 0.09);

    // Calibrated sea level: default kp[2]=0.52 yields ~32% few large landmasses and ~68% vast open sea!
    float seaLevel = 0.728 - kp[2] * 0.26;
    // Signed distance to coastline in screen units (> 0 = LAND, < 0 = OPEN SEA).
    float sdLand = (h - seaLevel) / (gradH * mScale);
    float land = smoothstep(-0.75 * u, 0.75 * u, sdLand);
    float seaDist = max(-sdLand, 0.0);
    float landDist = max(sdLand, 0.0);

    // 1) ONE crisp dry-point ink coastline right at the shore (uniform pixel width, zero glow!).
    float coastInk = ln(sdLand / u, w * 1.38);

    // 2) Three clean, strictly parallel, non-crossing thinner contour lines on the SEA side that FOLLOW the coast!
    // Uses direct height-drop contours (monotone with h -> ZERO branch creases, ZERO crossing!) + slope check to eliminate stray submerged shoal rings.
    float coastContours = 0.0;
    if (kp[4] > 0.01 && land < 0.99 && seaDist < 0.075) {
        float cAmt = clamp(kp[4], 0.0, 1.5);
        // Require a genuine coastal drop (eliminates ghostly underwater seamount rings in empty sea!).
        float realCoast = smoothstep(0.14, 0.26, gradH) * smoothstep(0.11, 0.22, gradS);
        float c1 = ln((seaDist - 0.0105) / u, w * 0.84) * 0.82;
        float c2 = ln((seaDist - 0.0230) / u, w * 0.68) * 0.60;
        float c3 = ln((seaDist - 0.0375) / u, w * 0.54) * 0.40;
        coastContours = clamp(max(c1, max(c2, c3)) * cAmt * realCoast, 0.0, 0.90) * (1.0 - land);
    }

    // 3) Quiet subtle inland elevation contour inside large landmasses.
    float inlandContour = 0.0;
    if (land > 0.05 && landDist > 0.028) {
        float elev1 = (s0 - (seaLevel + 0.062)) / (gradS * mScale);
        float elev2 = (s0 - (seaLevel + 0.118)) / (gradS * mScale);
        inlandContour = max(ln(elev1 / u, w * 0.56) * 0.34, ln(elev2 / u, w * 0.46) * 0.22) * land;
    }

    // 4) Crisp portolan rhumb lines (16 bearings) radiating across the open sea + subtle graticule (kp[3]).
    float rhumb = 0.0, grid = 0.0;
    float roseR = 0.142;
    if (kp[3] > 0.01) {
        float kL = clamp(kp[3], 0.0, 1.5);
        float outRose = smoothstep(roseR - u, roseR + 2.0 * u, r);
        float ra16 = abs(fract((ang + 3.141593) / 6.283185 * 16.0 + 0.5) - 0.5) * 6.283185 / 16.0 * r;
        float isMain8 = step(abs(fract((ang + 3.141593) / 6.283185 * 8.0 + 0.5) - 0.5), 0.18);
        float rhLine = ln(ra16 / u, w * mix(0.70, 0.98, isMain8)) * mix(0.46, 0.70, isMain8);
        rhumb = rhLine * outRose * mix(1.0, 0.32, land) * kL;

        vec2 gr = abs(fract(pageP * 4.0 + 0.5) - 0.5) / 4.0;
        grid = max(ln(gr.x / u, w * 0.58), ln(gr.y / u, w * 0.58)) * 0.28 * mix(1.0, 0.34, land) * outRose * kL;
    }

    // 5) Kept from Round 1: classic faceted 8-point nautical compass rose with degree ticks & North pointer.
    float roseInk = 0.0, roseFill = 0.0, roseMask = smoothstep(roseR + 1.5 * u, roseR - u, r);
    if (r < roseR + 0.034) {
        float rOuter = ln((r - roseR) / u, w * 1.15) * 0.96;
        float rMid = ln((r - roseR * 0.84) / u, w * 0.78) * 0.72;
        float rHub = ln((r - roseR * 0.16) / u, w * 0.80) * 0.84;
        float tStep = 6.2831853 / 32.0;
        float tD = abs(fract((ang + 3.141593) / tStep + 0.5) - 0.5) * tStep * r;
        float rTicks = ln(tD / u, w * 0.66) * smoothstep(roseR * 0.84 - u, roseR * 0.84 + u, r) * smoothstep(roseR + u, roseR - u, r) * 0.68;

        float a4 = mod(ang + 3.141593 + 0.785398, 1.570796) - 0.785398;
        float side4 = step(0.0, a4);
        float w4 = max(roseR - r, 0.0) * 0.22;
        float d4 = abs(r * sin(a4)) - w4;
        float in4 = smoothstep(u, -u, d4) * smoothstep(roseR + u, roseR - u, r);
        float edge4 = (ln(d4 / u, w * 0.92) * step(r, roseR + u) + ln((r * sin(a4)) / u, w * 0.72) * in4) * 0.96;

        float a8 = mod(ang + 3.141593, 1.570796) - 0.785398;
        float side8 = step(0.0, a8);
        float rSub = roseR * 0.74;
        float w8 = max(rSub - r, 0.0) * 0.18;
        float d8 = abs(r * sin(a8)) - w8;
        float in8 = smoothstep(u, -u, d8) * smoothstep(rSub + u, rSub - u, r) * (1.0 - in4);
        float edge8 = (ln(d8 / u, w * 0.74) * step(r, rSub + u) + ln((r * sin(a8)) / u, w * 0.60) * in8) * (1.0 - in4) * 0.78;

        vec2 np = q - vec2(0.0, roseR + 0.011);
        float nTip = smoothstep(u, -u, abs(np.x) - max(0.013 - np.y, 0.0) * 0.58) * smoothstep(-0.002, 0.001, np.y) * smoothstep(0.015, 0.012, np.y);

        roseFill = clamp(in4 * side4 * 0.70 + in8 * side8 * 0.46 + nTip * 0.88, 0.0, 0.88);
        roseInk = clamp(max(max(rOuter, max(rMid, max(rHub, rTicks))), max(edge4, max(edge8, nTip * 0.94))), 0.0, 0.98);
    }

    // Subtle fine antique rag-paper texture (delicate, quiet).
    float pulp = fbv(pageP * 5.2 + vec2(2.3, 4.1)) * 0.65 + vn(pageP * 28.0) * 0.35;
    float paperGrain = (pulp - 0.5) * 0.04;

    // --- TWO UNMISTAKABLY CLEAR TONES FOR LAND AND SEA IN BOTH DARK AND LIGHT! ---
    // Dark mode: deep maritime dark ocean (g~0.032, ink~0.56) vs clearly distinct lighter antique chart land (g~0.30, ink=0.0).
    // Light mode: clean bright open sea paper (g~0.02) vs unmistakably shaded parchment land wash (g~0.44, hot~0.14).
    float seaDarkG = 0.030 + 0.016 * pulp;
    float landDarkG = 0.295 + 0.045 * pulp + 0.045 * smoothstep(0.0, 0.08, landDist);
    float seaLightG = 0.016 + 0.018 * pulp;
    float landLightG = 0.44 + 0.06 * pulp + 0.05 * smoothstep(0.0, 0.08, landDist);

    float groundG = mix(mix(seaDarkG, landDarkG, land), mix(seaLightG, landLightG, land), lightPage);
    float mapLines = max(max(coastInk * 0.96, coastContours), max(inlandContour, max(rhumb, grid)));
    mapLines *= 1.0 - 0.88 * roseMask;
    float inkDraw = clamp(max(mapLines, max(roseInk * 0.98, roseFill)), 0.0, 0.98);

    float finalG = mix(groundG, mix(0.86, 0.92, lightPage) + paperGrain, inkDraw);
    float finalA = mix(
        mix(mix(0.12, 0.26, land), mix(0.04, 0.36, land), lightPage),
        mix(0.68 * coastInk * (1.0 - 0.86 * roseMask) + 0.60 * coastContours * (1.0 - 0.86 * roseMask) + 0.50 * rhumb + 0.74 * roseInk + 0.60 * roseFill,
            0.56 * coastInk * (1.0 - 0.86 * roseMask) + 0.50 * coastContours * (1.0 - 0.86 * roseMask) + 0.42 * rhumb + 0.66 * roseInk + 0.52 * roseFill, lightPage),
        inkDraw
    );

    float landHotLight = land * (1.0 - 0.86 * roseMask) * 0.14;
    float lineHotDark = clamp(0.32 * coastInk * (1.0 - 0.86 * roseMask) + 0.18 * coastContours * (1.0 - 0.86 * roseMask) + 0.36 * roseInk, 0.0, 0.46);
    float lineHotLight = clamp(0.66 * coastInk * (1.0 - 0.86 * roseMask) + 0.40 * coastContours * (1.0 - 0.86 * roseMask) + 0.24 * rhumb + 0.70 * roseInk + 0.48 * roseFill, 0.0, 0.78);

    g = clamp(finalG, 0.0, 0.96);
    a = clamp(finalA * mix(1.35, 0.6, peak), 0.0, 0.95);
    c2 = clamp(0.46 * land * (1.0 - 0.86 * roseMask) + 0.40 * roseFill, 0.0, 0.68);
    hot = clamp(mix(lineHotDark, max(landHotLight, lineHotLight), lightPage), 0.0, 0.80);
    ink = clamp(mix(0.58 * (1.0 - land) * (1.0 - inkDraw), 0.16 * land * (1.0 - inkDraw), lightPage), 0.0, 0.64);
    wh = 0.88;
}`,
};
