/* Styles that look like art: ink, prints and folded paper. */

/* Sumi-e ink wash: Song-dynasty shan-shui mountain scroll with 5 clearly stepped ink
 * ranges darkest at each brush crest and fading smoothly downwards into pale mist,
 * calligraphic dry-brush edge character, luminous textured moon, and xuan rice paper. */
export const SUMIE_FIELD = `
// Calligraphic shan-shui karst massif profile: steep-flanked asymmetric peaks, deep saddles
// and hand-brushed crag shoulders (no smooth semicircular domes).
float sumieRidge(float x, float fi) {
    // Domain-skewed ridge waves create authentic asymmetric brush-drawn peaks (steep rise, sweeping shoulder).
    float skew = 0.26 * (vn(vec2(x * 1.1 + fi * 4.3, 3.1 + fi)) - 0.5);
    float xs = x + skew;
    float n1 = vn(vec2(xs * 1.38 + fi * 6.3 + 2.4, 1.7 + fi * 2.3));
    float n2 = vn(vec2(xs * 2.95 + fi * 10.1 + 0.9, 4.9 + fi * 1.9));
    float n3 = vn(vec2(xs * 6.60 + fi * 15.7, 8.7 + fi * 3.1));
    float n4 = vn(vec2(xs * 16.5 + fi * 23.1, 2.5 + fi * 4.7));
    // Ridged crag character mixed with noble rounded karst crowns.
    float crag1 = pow(1.0 - abs(2.0 * n1 - 1.0), 1.45);
    float dome1 = pow(smoothstep(0.18, 0.88, n1), 1.35);
    float crag2 = pow(1.0 - abs(2.0 * n2 - 1.0), 1.65);
    float peak = mix(dome1, crag1, 0.52) * 0.64 + crag2 * 0.24 + (n3 - 0.5) * 0.14 + (n4 - 0.5) * 0.055;
    return clamp(peak, 0.0, 1.08);
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / max(ref.y, 1.0), wd = ref.x / max(ref.y, 1.0);
    vec2 q = rp / max(ref.y, 1.0);
    float lightPage = step(0.5, dot(base, vec3(0.3333)));
    float T = t;
    float paperK = kp[3];

    // Handmade xuan/washi mulberry paper grain (subtle laid fibers + delicate cotton tooth).
    float fiberH = vn(vec2(q.x * 26.0, q.y * 165.0));
    float tooth = vn(q * 62.0 + 3.1);
    float rag = 0.58 * tooth + 0.42 * fiberH;
    float paperMod = mix(1.0, 0.90 + 0.20 * rag, paperK);

    // Sky ground:
    // - Light page (kept from Round 1): crisp clean white xuan rice paper.
    // - Dark page: tranquil deep night zenith brightening smoothly into a luminous moonlit silver-mist band
    //   behind the distant ranges so all 5 ink steps read clearly from pale ghost peak to deep sumi foreground!
    float horBand = smoothstep(0.02, 0.46, q.y) * smoothstep(0.95, 0.32, q.y);
    float skyDark = (0.11 + 0.46 * horBand * (0.70 + 0.30 * kp[2])) * paperMod;
    float skyLight = 0.008 + (0.014 * rag) * paperK;
    float sg = mix(skyDark, skyLight, lightPage);
    float sa = mix(0.24 * horBand + 0.05, 0.04 * paperK, lightPage);
    float sk = mix(0.36 * smoothstep(0.28, 0.0, q.y), 0.0, lightPage);
    float sh = 0.0, slamp = 0.0, sc2 = 0.0;

    // Moon (dark mode: luminous silver-ivory orb with subtle soft lunar maria, spherical limb shading,
    // glowing moon-mist halo & delicate passing veil cloud — NEVER flat, NEVER dark!)
    // & warm hand-stamped vermilion seal sun (light mode, kept from Round 1).
    if (kp[4] > 0.01) {
        float xFit = mix(0.72, 1.0, smoothstep(0.45, 1.05, wd));
        vec2 sunPos = vec2(clamp(0.75 * wd, 0.28, wd - 0.14), 0.20);
        vec2 sd = q - sunPos;
        float sr = 0.050 * kp[4] * xFit;
        float wobble = 0.0012 * (vn(sd * 140.0 + 2.0) - 0.5);
        float sl = length(sd) + wobble;
        float disc = smoothstep(sr + 2.0 * u, sr - 1.8 * u, sl);
        float halo = (exp(-sl / max(sr * 2.4, 0.02)) * 0.28 + exp(-sl / max(sr * 6.5, 0.05)) * 0.14) * (1.0 - lightPage);

        // Luminous realistic moon surface: bright pale ivory (0.76..0.96) with soft subtle maria & limb falloff!
        vec2 mp = sd / max(sr, 0.005);
        float mr2 = clamp(dot(mp, mp), 0.0, 1.0);
        float limb = 0.84 + 0.16 * sqrt(max(1.0 - mr2, 0.0));
        float sideLight = 0.90 + 0.10 * clamp(dot(mp, normalize(vec2(-0.6, -0.5))) + 0.5, 0.0, 1.0);
        vec2 mw = vec2(fbv(mp * 2.1 + 1.4), fbv(mp * 2.1 + 7.2)) - 0.5;
        float maria = smoothstep(0.42, 0.72, fbv(mp * 1.9 + 0.65 * mw + vec2(3.8, 2.4)));
        // Delicate translucent ribbon of night cloud brushing gently across lower third of the moon.
        float moonCloud = smoothstep(0.50, 0.82, fbv(vec2(q.x * 4.8 - 0.025 * T, q.y * 15.0 + 1.8)))
                        * smoothstep(0.05, 0.72, mp.y) * 0.22;
        float moonVal = clamp((0.96 - 0.18 * maria) * limb * sideLight * (1.0 - moonCloud), 0.64, 0.98);
        float moonHot = clamp((0.68 - 0.34 * maria) * limb * (1.0 - moonCloud), 0.24, 0.72);

        // Light mode vermilion seal texture (kept from Round 1).
        float finePore = 0.55 * vn(sd * 240.0 + 4.5) + 0.45 * vn(vec2(sd.x * 110.0, sd.y * 360.0));
        float stampTex = mix(1.0, 0.86 + 0.22 * finePore, 0.45 + 0.55 * paperK);

        sg = mix(sg + halo, mix(moonVal, 0.14 * stampTex, lightPage), disc);
        sa = mix(sa + halo * 0.28, mix(0.12 + 0.16 * maria, 0.10, lightPage), disc);
        slamp = mix(slamp, lightPage * 0.90 * stampTex, disc);
        sh = mix(sh + halo * 0.16, (1.0 - lightPage) * moonHot, disc);
        sk *= 1.0 - disc;
    }

    // Plan B: Asymmetric Song-dynasty shanshui composition ("one-corner" poise: bold karst massif rising on
    // the left & lower-right, leaving open luminous mist sky under the moon on the upper-right!).
    float N = clamp(floor(kp[0] + 0.5), 2.0, 6.0);
    float inkK = clamp(kp[1], 0.1, 1.5);
    float mistK = kp[2];
    float bleedK = kp[5];
    float xNorm = q.x / max(wd, 0.3);

    for (int i = 0; i < 6; i++) {
        float fi = float(i);
        if (fi >= N) break;
        float f = N > 1.5 ? fi / (N - 1.0) : 1.0;

        // Asymmetric lateral poise per range so the 5 silhouettes interlock dramatically instead of 5 parallel bands!
        float asym = mix(
            0.52 + 0.64 * smoothstep(0.68, 0.06, xNorm),          // Soaring distant karst massif on left, calm mist under moon on right!
            0.50 + 0.64 * smoothstep(0.16, 0.86, abs(xNorm - 0.40) * 1.48),   // Dramatic near framing crags!
            smoothstep(0.20, 0.85, f)
        );

        float X = q.x * mix(0.95, 1.32, f) + 0.0070 * T * (0.14 + 0.86 * f) + fi * 1.35;
        float hR = sumieRidge(X, fi);
        float hR2 = sumieRidge(X + 0.026, fi);
        float slope = (hR2 - hR) / 0.026;

        // Generous soaring shan-shui karst peaks with wide misty valley breathing room between every tier!
        float baseY = mix(0.51, 1.00, pow(f, 0.94));
        float peakAmp = mix(0.30, 0.40, f) * asym;
        float ridgeY = baseY - peakAmp * hR;

        // Organic hand-brushed calligraphic ridge edge: horsehair bristle skip + rough paper tooth + wet ink bleed!
        float bGrain1 = vn(vec2(X * 32.0 + fi * 7.1, ridgeY * 70.0));
        float bGrain2 = vn(vec2(X * 86.0 + fi * 11.3, q.y * 95.0));
        float edgeTooth = 0.60 * bGrain1 + 0.40 * bGrain2;
        // Steep slopes show bolder rough dry-brush crag texture; soft misty passes stay gentler.
        float steepness = clamp(abs(slope) * 0.55, 0.0, 1.0);
        float brushJut = (edgeTooth - 0.5) * (0.0068 + 0.0115 * f * (0.45 + 0.55 * steepness)) * (0.45 + 0.55 * paperK);
        float dy = q.y - (ridgeY + brushJut);
        float bleed = 1.3 * u + (0.0022 + 0.0060 * bleedK) * mix(1.25, 0.42, f) * (0.40 + 1.15 * edgeTooth);
        if (dy < -bleed * 1.8) continue;
        float inM = smoothstep(-bleed, bleed, dy);

        // Diagonal pima-tsun (hemp-fiber) dry-brush strokes sweeping down the mountain flanks from the crest.
        float sDir = clamp(slope * 0.50, -0.75, 0.75);
        vec2 brushUv = vec2(X * 26.0 - dy * sDir * 14.0, dy * 32.0 + fi * 5.7);
        float b1 = vn(brushUv);
        float b2 = vn(brushUv * vec2(2.7, 1.6) + 4.3);
        float dryBrush = 0.42 + 0.78 * (0.58 * b1 + 0.42 * b2);
        // Calligraphic flying-white bristle skips (feibai) right along the brushed top crest!
        float feibai = mix(1.0, 0.54 + 0.58 * edgeTooth, exp(-max(dy, 0.0) * 52.0) * (0.42 + 0.58 * paperK));
        float flankShade = smoothstep(-1.1, 1.1, -slope);

        // Rolling pale valley mist ribbons drifting softly between every mountain plane.
        float mDrift = 0.060 * T * (0.40 + 0.60 * f);
        float mistN = 0.62 * vn(vec2(q.x * 1.85 - mDrift + fi * 3.7, q.y * 5.6 + fi * 2.1))
                    + 0.38 * vn(vec2(q.x * 4.20 - mDrift * 1.45 + fi * 7.3, q.y * 10.5 + 1.4));

        // --- LIGHT PAGE (KEPT FROM ROUND 1 — authentic rice paper + layered sumi ink washes) ---
        float crestPoolL = exp(-max(dy, 0.0) * mix(12.0, 17.0, f));
        float inkWeightL = clamp((0.40 + 0.60 * crestPoolL) * (0.64 + 0.44 * flankShade) * mix(0.82, dryBrush, 0.58 + 0.34 * paperK) * feibai, 0.12, 1.34);
        float valleyMistL = clamp(mistK * smoothstep(0.010, 0.072, dy) * mix(0.98, 0.40, pow(f, 1.35))
                          * smoothstep(0.08, 0.58, mistN + 0.76 * smoothstep(0.020, 0.10, dy)), 0.0, 0.95);
        float lDepth = pow(f, 0.82);
        float lightWashG = clamp(mix(0.30, 0.94, lDepth) * inkWeightL * min(inkK, 1.35) * paperMod, 0.08, 0.95);
        float lightInkHot = clamp(mix(0.06, 0.78, pow(f, 1.05)) * (0.48 + 0.52 * crestPoolL) * (0.62 + 0.38 * dryBrush) * min(inkK, 1.35) * (1.0 - 0.92 * valleyMistL), 0.0, 0.82);
        float lightToneG = mix(lightWashG, skyLight + 0.008 * paperK, valleyMistL);

        // --- DARK PAGE: TRUE SUMI-E INK WASH — DARKEST AT TOP EDGE dy=0 -> FADES IMMEDIATELY DOWN INTO PALE MIST! ---
        // Crisp, lush downward wash fade (washDepth 0.028..0.068) so EVERY single ridge clearly dissolves into
        // luminous pale valley mist BEFORE the next nearer darker ridge rises out of it — ZERO cut-paper dark bands!
        float washDepth = mix(0.028, 0.068, f) * (0.68 + 0.64 * mistN);
        float inkFade = exp(-max(dy, 0.0) / max(washDepth, 0.014));
        // Mist blooms smoothly right down every flank (strong on rows 0..3; nearest row 4 stays grounded deeper at base).
        float downMist = clamp((1.0 - inkFade) * (0.68 + 0.32 * mistK) * mix(1.0, 0.56, pow(f, 2.0)) * (0.85 + 0.25 * mistN), 0.0, 0.98);

        // FIVE UNMISTAKABLE CLEAR TONAL STEPS AT THE RIDGE CRESTS (far pale -> near pitch ink):
        // Row 0: 0.35 | Row 1: 0.24 | Row 2: 0.15 | Row 3: 0.068 | Row 4: 0.012
        float topCrestG = mix(0.35, 0.012, pow(f, 0.88)) * (0.86 + 0.30 * (dryBrush - 0.5)) * paperMod;
        // Luminous pale valley mist below each ridge (clearly paler than the crest above it & the next crest below it!):
        // Row 0: 0.62 | Row 1: 0.55 | Row 2: 0.47 | Row 3: 0.37 | Row 4: 0.18
        float botMistG = mix(0.62, 0.18, pow(f, 1.40)) * (0.90 + 0.18 * mistN) * paperMod;
        float darkToneG = mix(topCrestG, botMistG, downMist);

        // Matching stepped sumi ink concentration — strictly MAXIMUM at dy=0, tapering monotonically down to 0 in pale mist!
        float topCrestInk = mix(0.00, 0.95, pow(f, 1.05)) * clamp(inkK, 0.35, 1.25);
        float darkToneInk = clamp(topCrestInk * inkFade * (0.78 + 0.22 * flankShade) * feibai * (1.0 - 0.88 * downMist), 0.0, 0.95);

        float toneG = mix(darkToneG, lightToneG, lightPage);
        float toneInk = mix(darkToneInk, clamp(mix(0.06, 0.38, f) * crestPoolL * (1.0 - valleyMistL), 0.0, 0.44), lightPage);
        float toneA = mix(
            mix(0.14 * (1.0 - 0.5 * f), 0.30 * (1.0 - 0.30 * f), downMist),
            mix(mix(0.14, 0.46, lDepth) * (0.6 + 0.4 * crestPoolL), 0.03, valleyMistL),
            lightPage
        );

        sg = mix(sg, toneG, inM);
        sa = mix(sa, toneA, inM);
        sk = mix(sk, toneInk, inM);
        sc2 = mix(sc2, mix(downMist * 0.42 * (1.0 - 0.35 * f), valleyMistL * 0.48 * (1.0 - 0.35 * f), lightPage), inM);
        sh = mix(sh, lightPage * lightInkHot, inM);
        slamp *= 1.0 - inM;
    }

    g = clamp(sg, 0.0, 0.96);
    a = clamp(sa * mix(1.35, 0.6, peak), 0.0, 1.0);
    c2 = clamp(sc2, 0.0, 0.72);
    hot = clamp(sh, 0.0, 0.84);
    ink = clamp(sk, 0.0, 0.95);
    lamp = clamp(slamp, 0.0, 0.92);
    wh = 0.90;
}
`;

/* Printed waves: an original ukiyo-e woodblock seascape with one sweeping
 * overhanging crest, carved foam claws, flat stepped ink tones and wood grain. */
export const WOODBLOCK_FIELD = `
float sminW(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
}
// Signed distance to a tapered curved claw/capsule from a0 to b0 with radii r0 -> r1.
float clawSeg(vec2 p, vec2 a0, vec2 b0, float r0, float r1) {
    vec2 pa = p - a0, ba = b0 - a0;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
    return length(pa - ba * h) - mix(r0, r1, h);
}
// Sculptural overhanging wave crest sweeping up from the right and curling left over
// an elliptical hollow barrel centered at hC. Returns dWater (negative inside water)
// and outputs dFoam (unified SDF of the carved foam crest & branching claw fingers).
float heroCurl(vec2 q, vec2 hC, vec2 hRad, float curlAmt, float foamAmt, float phase, out float dFoam) {
    dFoam = 9.0;
    vec2 dp = (q - hC) / hRad;
    float sc = min(hRad.x, hRad.y);
    float r = length(dp);
    float ang = atan(-dp.y, dp.x);
    if (ang < -1.15) ang += 6.283185;
    float maxA = 1.62 + 1.12 * clamp(curlAmt, 0.0, 1.5);
    float s = clamp((ang + 0.42) / max(maxA + 0.42, 0.5), 0.0, 1.0);

    // Smooth spiral hollow barrel and tapering breaking arm.
    float rIn = 1.02 - 0.22 * s * s;
    float thick = mix(1.32, 0.24, pow(s, 0.80)) * (0.88 + 0.12 * sin(s * 3.14159));
    float rMid = rIn + 0.5 * thick;
    float dArc = (abs(r - rMid) - 0.5 * thick) * sc;

    float overA = max(ang - maxA, 0.0);
    float underA = max(-0.42 - ang, 0.0);
    float d = dArc;
    if (overA > 0.0) {
        d = (length(vec2(max(abs(r - rMid) - 0.5 * thick, 0.0), overA * rMid)) - 0.035) * sc;
    } else if (underA > 0.0) {
        d = length(vec2(max(dArc, 0.0), underA * rMid * sc));
    }

    // Unified carved foam SDF: scalloped foam crown along the back arch splitting cleanly
    // into 6 separate plump curved woodblock claw-fingers of varied lengths at the breaking tip.
    if (foamAmt > 0.01 && r > rIn - 0.70 && r < rIn + thick + 1.30) {
        float fm = min(foamAmt, 1.35);
        // 1) Scalloped foam crown along the upper arch, narrowing smoothly into the finger root collar
        // without pinching into a narrow wrist or bloating between the fingers.
        if (ang > 0.30 && ang < maxA + 0.24) {
            float tipZ = smoothstep(0.32, 0.86, s);
            float collarTaper = 1.0 - 0.48 * smoothstep(maxA - 0.82, maxA - 0.12, ang);
            float lob1 = 0.5 + 0.5 * sin(ang * 13.0 - phase * 0.55 + 0.5 * sin(ang * 5.0));
            float lob2 = 0.5 + 0.5 * sin(ang * 25.0 + 1.1);
            float fOut = rIn + thick + (0.03 + (0.16 * lob1 + 0.06 * lob2) * collarTaper) * tipZ * fm;
            float fIn = rIn + thick - (0.08 + (0.24 + 0.16 * lob1) * tipZ * collarTaper) * thick * fm;
            float fMid = 0.5 * (fOut + fIn), fHalf = max(0.5 * (fOut - fIn), 0.018);
            float dCrown = (abs(r - fMid) - fHalf) * sc;
            float endA = max(0.44 - ang, ang - (maxA - 0.03));
            if (endA > 0.0) dCrown = length(vec2(max(dCrown, 0.0), endA * rMid * sc));
            dFoam = min(dFoam, dCrown);
        }
        // 2) 6 distinct plump curved woodblock foam fingers of varied lengths sweeping smoothly off the crest.
        for (int c = 0; c < 6; c++) {
            float fc = float(c);
            float ca = maxA - 0.84;
            float radFrac = 0.96;
            float reach = 0.46;
            float spread = 0.50;
            float hook = 0.42;
            float r0 = 0.088;
            if (c == 1) { ca = maxA - 0.60; radFrac = 0.94; reach = 0.68; spread = 0.42; hook = 0.50; r0 = 0.102; }
            else if (c == 2) { ca = maxA - 0.38; radFrac = 0.92; reach = 0.44; spread = 0.30; hook = 0.48; r0 = 0.090; }
            else if (c == 3) { ca = maxA - 0.18; radFrac = 0.88; reach = 0.72; spread = 0.22; hook = 0.56; r0 = 0.108; }
            else if (c == 4) { ca = maxA - 0.02; radFrac = 0.64; reach = 0.48; spread = -0.06; hook = 0.52; r0 = 0.092; }
            else if (c == 5) { ca = maxA - 0.04; radFrac = 0.22; reach = 0.36; spread = -0.44; hook = 0.46; r0 = 0.080; }

            float cs = clamp((ca + 0.42) / max(maxA + 0.42, 0.5), 0.0, 1.0);
            float crIn = 1.02 - 0.22 * cs * cs;
            float cTh = mix(1.32, 0.24, pow(cs, 0.80)) * (0.88 + 0.12 * sin(cs * 3.14159));
            float radBase = crIn + cTh * radFrac;
            vec2 baseP = vec2(cos(ca), -sin(ca)) * radBase;
            vec2 tang = vec2(-sin(ca), -cos(ca));
            vec2 outN = vec2(cos(ca), -sin(ca));
            float sway = 0.04 * sin(phase * 0.7 + fc * 2.1);
            vec2 dirF = normalize(tang + (spread + sway) * outN);
            // Smooth downward-and-inward breaking-wave hook perpendicular to dirF.
            vec2 curlN = vec2(-dirF.y, dirF.x);
            if (dot(curlN, vec2(0.28, 1.0)) < 0.0) curlN = -curlN;
            float Lf = reach * fm;
            vec2 p1 = baseP + dirF * (0.36 * Lf) + curlN * (0.06 * hook * Lf);
            vec2 p2 = baseP + dirF * (0.72 * Lf) + curlN * (0.22 * hook * Lf);
            vec2 tipP = baseP + dirF * Lf + curlN * (0.48 * hook * Lf);
            float w0 = r0 * fm;
            float w1 = w0 * 0.72;
            float w2 = w0 * 0.54;
            float w3 = max(w0 * 0.38, 0.032 * fm);
            float cl = min(clawSeg(dp, baseP, p1, w0, w1),
                       min(clawSeg(dp, p1, p2, w1, w2), clawSeg(dp, p2, tipP, w2, w3))) * sc;
            dFoam = sminW(dFoam, cl, 0.0038);
        }
    }
    return d;
}

void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / ref.y, wd = ref.x / ref.y;
    vec2 q = rp / ref.y;
    float T = t * kp[5] * 0.18;
    float lw0 = max(u * 1.10, 0.0020 * kp[3]);

    // Visible horizontal cherry-wood block grain (mokume) & hand-pulled washi paper texture.
    float gWarp = 4.6 * fbv(vec2(q.x * 1.15, q.y * 3.2 + 1.7)) + 1.3 * vn(vec2(q.x * 3.8, q.y * 10.5));
    float rings = 0.5 + 0.5 * sin(q.y * 48.0 + gWarp * 5.2);
    float fineGrain = vn(vec2(q.x * 2.4, q.y * 88.0 + gWarp * 2.0));
    float woodTex = 0.84 + 0.19 * rings + 0.10 * (fineGrain - 0.5);

    // Quiet ukiyo-e sky: clean textured paper with a traditional top bokashi wash showing wood grain.
    float topBokashi = smoothstep(0.26, 0.0, q.y) * 0.19;
    float horMist = smoothstep(0.26, 0.60, q.y) * 0.09;
    float skyGrain = (0.032 * (rings - 0.5) + 0.016 * (fineGrain - 0.5)) * (0.45 + 0.55 * smoothstep(0.32, 0.0, q.y) + 0.35 * horMist);
    g = clamp((0.038 + topBokashi + horMist) * woodTex + skyGrain, 0.015, 0.38);
    a = 0.38 * smoothstep(0.28, 0.0, q.y) + 0.16 * horMist;
    ink = 0.14 * smoothstep(0.25, 0.0, q.y);
    hot = 0.0; c2 = 0.0;

    // Subtle flat-printed distant woodblock horizon cloud bars.
    float cb1 = smoothstep(0.015 + u, 0.013 - u, abs(q.y - 0.29 - 0.006 * sin(q.x * 2.0 + 0.03 * T))) * smoothstep(0.35, 0.68, vn(vec2(q.x * 1.4 - 0.02 * T, 4.1)));
    g += 0.038 * cb1 * woodTex; a = max(a, 0.22 * cb1);

    // Distant serene asymmetric volcanic headland on the left horizon (concave slopes, true elevation snow cap).
    if (kp[4] > 0.01 && q.y > 0.28 && q.y < 0.72) {
        float mCen = clamp(0.23 * wd, 0.12, 0.38);
        float mx = (q.x - mCen) / max(0.24, 0.15 * wd);
        float xL = mx < 0.0 ? mx * 1.30 : mx * 0.76;
        float mainPeak = 1.0 / pow(1.0 + xL * xL * 1.65, 1.35);
        float subRidge = 0.38 / pow(1.0 + pow2((mx - 0.92) * 1.15), 1.4);
        float crag = 0.018 * (fbv(vec2(q.x * 9.0 + 1.8, 3.2)) - 0.5);
        float hPeak = max(mainPeak, subRidge);
        float mtY = 0.60 - 0.195 * kp[4] * hPeak + crag * smoothstep(0.15, 0.65, hPeak);
        float dMt = q.y - mtY;
        float inMt = smoothstep(-u, u, dMt);
        if (inMt > 0.001) {
            // Crisp angled sunlit facet vs shaded facet + elevation-based summit snow cap (not an outline pipe!).
            float ridge = 0.02 + 0.26 * (dMt / max(0.18 * kp[4], 0.05)) + 0.02 * sin(q.y * 22.0);
            float litFace = smoothstep(ridge - 0.025, ridge + 0.025, mx);
            float summitY = 0.60 - 0.195 * kp[4];
            float snowLevel = summitY + 0.062 * kp[4] + 0.016 * sin(mx * 11.0 + 0.8) * smoothstep(0.0, 0.35, abs(mx));
            float snow = smoothstep(snowLevel + 0.004, snowLevel - 0.004, q.y);
            float baseMist = smoothstep(0.05, 0.16, dMt) * 0.68;
            float mtTone = mix(mix(0.14, 0.30, litFace), 0.78, snow) * woodTex;
            mtTone = mix(mtTone, 0.07 * woodTex, baseMist);
            float mtKey = smoothstep(lw0 * 0.85 + u, lw0 * 0.25, abs(dMt));
            g = mix(g, mtTone, inMt);
            a = mix(a, mix(0.62, 0.14, snow), inMt);
            hot = mix(hot, 0.24 * snow, inMt);
            ink = mix(ink, mix(0.50, 0.18, litFace) * (1.0 - snow) * (1.0 - baseMist), inMt);
            g = mix(g, 0.030, mtKey); a *= 1.0 - mtKey; ink = mix(ink, 0.86, mtKey);
        }
    }

    // Layered ukiyo-e ocean swells from back to front, with ONE grand sweeping overhanging wave crest on the right.
    float N = clamp(floor(kp[0] + 0.5), 2.0, 8.0);
    float curl = kp[1], foamK = kp[2];
    float heroRow = max(N - 2.0, 1.0);
    float heroX = clamp(0.71 * wd, 0.25, wd - 0.16) + 0.024 * sin(T * 0.52);

    for (int i = 0; i < 8; i++) {
        float fi = float(i); if (fi >= N) break;
        float f = N > 1.5 ? fi / (N - 1.0) : 1.0;
        float baseY = mix(0.56, 0.93, pow(f, 0.92));
        float amp = mix(0.024, 0.062, f);
        float freq = mix(4.2, 2.0, f);
        float ph = q.x * freq + T * mix(0.18, 0.42, f) + fi * 1.95;
        float wShape = sin(ph + 0.40 * sin(ph)) + 0.28 * sin(ph * 1.72 - 0.22 * T + fi * 3.1) + 0.18 * (vn(vec2(q.x * 2.2 + 0.12 * T, fi * 7.3)) - 0.5);
        float waveY = baseY - amp * wShape;
        float dWater = waveY - q.y;
        float dFoam = 9.0;

        bool isHero = abs(fi - heroRow) < 0.5;
        if (isHero && curl > 0.06) {
            float scaleW = 0.72 + 0.28 * min(wd, 1.25);
            vec2 hRad = vec2(0.155, 0.120) * scaleW * (0.55 + 0.45 * min(curl, 1.35));
            vec2 hC = vec2(heroX, baseY - 0.135 * scaleW + 0.011 * sin(T * 0.62));
            float riseBack = 0.19 * scaleW * exp(-pow2((q.x - (hC.x + hRad.x * 1.25)) / (hRad.x * 2.35))) * min(curl, 1.3);
            float trough = 0.045 * scaleW * exp(-pow2((q.x - (hC.x - hRad.x * 1.05)) / (hRad.x * 1.2))) * min(curl, 1.3);
            dWater = (waveY - riseBack + trough) - q.y;
            float dfc = 9.0;
            float dc = heroCurl(q, hC, hRad, curl, foamK, T, dfc);
            dWater = sminW(dWater, dc, hRad.y * 0.42);
            dFoam = dfc;
        }

        // Combined outer silhouette of water + carved foam claws: ONE clean single keyline!
        float dTotal = min(dWater, dFoam);
        float inAny = smoothstep(u, -u, dTotal);

        // Crisp delicate spray droplets arcing cleanly off the hero breaking lip.
        if (isHero && foamK > 0.05 && curl > 0.25 && inAny < 0.5) {
            float scaleW = 0.72 + 0.28 * min(wd, 1.25);
            vec2 spC = vec2(heroX - 0.24 * scaleW * min(curl, 1.3), baseY - 0.24 * scaleW);
            vec2 sd = q - spC;
            if (dot(sd, sd) < 0.075) {
                vec2 sg = (sd + vec2(0.010 * T, 0.006 * sin(T + sd.x * 6.0))) * 34.0;
                vec2 cid = floor(sg), cf = fract(sg) - 0.5;
                float hs = h3(cid + 19.3);
                if (hs < 0.18 * foamK) {
                    vec2 off = 0.28 * (vec2(h3(cid + 3.1), h3(cid + 8.7)) - 0.5);
                    float env = smoothstep(0.26, 0.05, length(sd * vec2(0.9, 1.2)));
                    float dr = (0.09 + 0.09 * h3(cid + 5.5)) * env;
                    float dDrop = length(cf - off) - dr;
                    float dropFill = smoothstep(34.0 * u, -34.0 * u, dDrop) * step(0.18, env);
                    if (dropFill > 0.001) {
                        g = mix(g, 0.84 * woodTex, dropFill); a = mix(a, 0.15, dropFill); hot = max(hot, 0.30 * dropFill); ink *= 1.0 - dropFill;
                    }
                }
            }
        }

        if (inAny <= 0.001) continue;

        float depth = max(-dWater, 0.0);
        // Flat stepped woodblock ink planes (pale upper crest, mid body, deep indigo trough).
        float band1 = smoothstep(0.050 + 0.012 * sin(ph * 1.5), 0.042 + 0.012 * sin(ph * 1.5), depth);
        float band2 = smoothstep(0.125 + 0.018 * cos(ph * 1.2), 0.115 + 0.018 * cos(ph * 1.2), depth);
        float cDeep = mix(0.22, 0.11, f);
        float cMid = mix(0.36, 0.25, f);
        float cHigh = mix(0.52, 0.40, f);
        float flatInk = mix(mix(cDeep, cMid, band2), cHigh, band1);

        // Seamless hand-carved water-flow veins following distance from the unified wave+curl contour.
        float vCoord = depth * mix(44.0, 28.0, f) + 0.42 * sin(q.x * 4.0 + 0.2 * T + fi);
        float vId = floor(vCoord), vF = abs(fract(vCoord) - 0.5);
        float strokeMask = smoothstep(0.28, 0.68, vn(vec2(q.x * 4.5 + 0.15 * T + vId * 2.3, fi * 7.1 + vId * 3.7)));
        float vein = smoothstep(0.10, 0.035, vF) * smoothstep(0.16, 0.015, depth) * strokeMask * 0.16;
        float bodyTone = (flatInk + vein) * woodTex;

        // Carved scalloped ridge foam along regular swell tops + unified claw foam on the hero crest.
        float crestHigh = smoothstep(-0.05, 0.80, wShape);
        float fing = 0.55 * sin(q.x * mix(44.0, 26.0, f) + ph * 1.3) + 0.45 * sin(q.x * mix(86.0, 48.0, f) - fi * 2.7);
        float fDepth = (0.006 + 0.020 * crestHigh * pow(0.5 + 0.5 * fing, 1.4)) * foamK;
        float ridgeFoam = smoothstep(fDepth + u, fDepth - u, depth) * smoothstep(-0.15, 0.35, wShape) * step(0.01, foamK);
        float clawFoam = smoothstep(u, -u, dFoam);
        float foam = clamp(max(ridgeFoam, clawFoam), 0.0, 1.0);

        // ONE crisp sumi woodblock keyline hugging the combined outer contour, plus a subtle
        // carved inner seam separating the foam cap from the water body underneath.
        float outerKey = smoothstep(lw0 + u, lw0 * 0.32, abs(dTotal));
        float innerClawKey = smoothstep(lw0 * 0.72 + u, lw0 * 0.22, abs(dFoam)) * smoothstep(-lw0, -3.0 * lw0, dWater) * 0.62;
        float innerRidgeKey = step(0.15, ridgeFoam) * smoothstep(lw0 * 0.68 + u, lw0 * 0.22, abs(depth - fDepth)) * (1.0 - clawFoam) * 0.58;
        float key = max(outerKey, max(innerClawKey, innerRidgeKey));

        float colG = mix(bodyTone, 0.86 * woodTex, foam);
        float colA = mix(0.84 - 0.14 * f, 0.14, foam);
        float colInk = mix(mix(0.48, 0.22, band1) * (1.0 - 0.5 * vein), 0.0, foam);
        g = mix(g, colG, inAny);
        a = mix(a, colA, inAny);
        c2 = mix(c2, band1 * (1.0 - foam) * 0.65, inAny);
        hot = mix(hot, 0.32 * foam, inAny);
        ink = mix(ink, colInk, inAny);

        g = mix(g, 0.028, key);
        a *= 1.0 - key;
        hot *= 1.0 - key;
        c2 *= 1.0 - key;
        ink = mix(ink, 0.90, key);
    }
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
    wh = 0.84;
}
`;

/* Art Deco: 1920s architectural sunburst fan scallops, stepped chevrons and
 * sweeping brushed-gold gallery light. */
export const ARTDECO_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float sc = kp[0], u = sc / ref.y;
    vec2 q = (rp - 0.5 * ref) / ref.y * sc;
    float T = t * kp[3];
    // Tightly interlocked half-stepped Art Deco fan scallop rows (zero horizontal gaps).
    float rowH = 0.50;
    float baseRow = floor(q.y / rowH);
    float lw0 = 0.020 * kp[2] + u;
    float line = 0.0, relief = 0.0, rays = 0.0;

    for (int r = -1; r <= 2; r++) {
        float ry = baseRow + float(r);
        float shift = 0.5 * mod(ry, 2.0);
        float cx = floor(q.x + shift) - shift + 0.5;
        vec2 o = vec2(q.x - cx, ry * rowH - q.y);
        float d = length(o), an = atan(o.y, o.x);
        if (d < 0.54 && o.y >= -0.02) {
            float N = floor(kp[1] + 0.5);
            float arcs = abs(fract(d * N / 0.52) - 0.5) * 0.52 / N;
            float arcL = 1.0 - smoothstep(lw0 * 0.45, lw0 * 0.45 + u, arcs);
            float outerL = 1.0 - smoothstep(lw0 * 0.65, lw0 * 0.65 + u, abs(d - 0.52));
            float raysN = floor(kp[5] + 0.5);
            float rayD = abs(sin(an * raysN)) * d / max(raysN, 1.0);
            float rayL = (1.0 - smoothstep(lw0 * 0.32, lw0 * 0.32 + u, rayD)) * step(0.11, d);
            float mask = smoothstep(0.52 + u, 0.52 - u, d);
            line = mix(line, max(max(arcL, outerL), 0.72 * rayL), mask);
            relief = mix(relief, (0.35 + 0.65 * (1.0 - d / 0.52)) * (0.75 + 0.25 * cos(an * raysN * 2.0)), mask);
            rays = mix(rays, smoothstep(0.12, 0.52, d) * (0.5 + 0.5 * cos(an * raysN)), mask);
        }
    }
    // Diagonal sweeping gallery sheen.
    vec2 sp = (rp - 0.5 * ref) / ref.y;
    float sheen = 0.45 + 0.55 * sin(sp.x * 2.6 + sp.y * 1.9 - 0.45 * T);
    float sheen2 = pow(0.5 + 0.5 * sin(sp.x * 4.5 - sp.y * 3.0 + 0.28 * T), 4.0);
    g = 0.04 + 0.22 * relief * kp[4] * sheen + 0.72 * line * (0.55 + 0.45 * sheen + 0.35 * sheen2);
    a = clamp(0.88 * line + 0.45 * rays * sheen * kp[4], 0.0, 1.0);
    hot = 0.65 * line * sheen2 + 0.18 * relief * sheen2 * kp[4];
    ink = 0.72 * (1.0 - clamp(line * 1.4 + 0.4 * relief * kp[4], 0.0, 1.0));
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

/* Shape tiles: a geometric composition of slow-gliding circles,
 * quarter-arcs, architectural bars and fine grid lines. */
export const BAUHAUS_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float sc = kp[0], u = sc / ref.y;
    vec2 q = rp / ref.y * sc;
    float T = t * kp[2];
    vec2 c = floor(q), f = fract(q);
    vec2 id = mod(c, 251.0);
    float h1 = h3(id + 1.1), h2 = h3(id + 4.7), h3v = h3(id + 8.3);

    // Subtle drafting grid behind the tiles.
    float gd = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y));
    float grid = (1.0 - smoothstep(0.008, 0.008 + 1.5 * u, gd)) * kp[4];
    g = 0.04 + 0.16 * grid; a = 0.22 * grid; ink = 0.18; hot = 0.0;

    if (h1 < kp[1]) {
        // Rotate tile coordinates cleanly in 90-degree increments + gentle slow breathing.
        float r90 = floor(h2 * 4.0) * 1.570796;
        vec2 p = rot(r90) * (f - 0.5) + 0.5;
        float kind = floor(h3v * 4.0);
        float sh = 0.0, stroke = 0.0;
        float w = 0.26 * kp[3];
        if (kind < 0.5) {
            // Quarter-circle arc from corner.
            float d = length(p);
            sh = smoothstep(0.5 + w + u, 0.5 + w - u, d) * smoothstep(0.5 - w - u, 0.5 - w + u, d);
        } else if (kind < 1.5) {
            // Breathing centred disc.
            float rad = 0.28 + 0.06 * sin(0.45 * T + 20.0 * h1);
            sh = smoothstep(rad + u, rad - u, length(p - 0.5));
        } else if (kind < 2.5) {
            // Half-circle + counterweight bar.
            float semi = smoothstep(0.5 + u, 0.5 - u, length(p - vec2(0.5, 0.0))) * step(0.0, p.y);
            float bar = smoothstep(w * 0.5 + u, w * 0.5 - u, abs(p.y - 0.78)) * step(0.12, p.x) * step(p.x, 0.88);
            sh = max(semi, bar);
        } else {
            // Diagonal geometric split + corner ring.
            float diag = smoothstep(u, -u, (p.x + p.y) - 1.0);
            stroke = smoothstep(0.025 + u, 0.025 - u, abs(length(p - 0.5) - 0.30));
            sh = diag * 0.65;
        }
        float wave = 0.55 + 0.45 * sin(0.30 * T + 0.6 * c.x + 0.4 * c.y + 10.0 * h2);
        float tone = mix(0.22, 0.72, wave * kp[5]);
        g = mix(g, tone, sh);
        if (h2 > 0.58) c2 = max(c2, sh * 0.88);
        else a = mix(a, h2 > 0.24 ? 0.88 : 0.16, sh);
        hot = max(hot, 0.25 * sh * smoothstep(0.85, 1.0, wave));
        ink = mix(ink, 0.35 * (1.0 - wave), sh);
        g = max(g, 0.75 * stroke); a = max(a, 0.75 * stroke);
    }
    // Tactile print paper speckle.
    g += 0.025 * (h3(floor(rp)) - 0.5);
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

/* Origami: crisp folded triangular/diamond paper tessellation catching slow
 * studio directional light in 3D relief. */
export const ORIGAMI_FIELD = `
float foldH(vec2 id, float T) {
    vec2 m = mod(id, 251.0);
    float h = h3(m + 1.3);
    return 0.5 + 0.5 * sin(0.45 * T + 6.28318 * h + 1.4 * vn(id * 0.55 + 0.06 * T));
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float sc = kp[0], u = sc / ref.y;
    vec2 q = rot(radians(kp[5])) * (rp - 0.5 * ref) / ref.y * sc;
    float T = t * kp[4];
    // Alternating-diagonal folded origami diamond tessellation.
    vec2 c = floor(q), f = fract(q);
    bool alt = mod(c.x + c.y, 2.0) > 0.5;
    float diagVal = alt ? (f.x - f.y) : (f.x + f.y - 1.0);
    bool sideA = diagVal > 0.0;
    float h00 = foldH(c, T), h10 = foldH(c + vec2(1.0, 0.0), T), h01 = foldH(c + vec2(0.0, 1.0), T), h11 = foldH(c + vec2(1.0, 1.0), T);
    vec3 vA, vB, vC;
    if (alt) {
        vA = sideA ? vec3(1.0, 0.0, h10 * kp[1]) : vec3(0.0, 1.0, h01 * kp[1]);
        vB = vec3(0.0, 0.0, h00 * kp[1]);
        vC = vec3(1.0, 1.0, h11 * kp[1]);
    } else {
        vA = sideA ? vec3(1.0, 1.0, h11 * kp[1]) : vec3(0.0, 0.0, h00 * kp[1]);
        vB = vec3(1.0, 0.0, h10 * kp[1]);
        vC = vec3(0.0, 1.0, h01 * kp[1]);
    }
    vec3 N = normalize(cross(vB - vA, vC - vA));
    if (N.z < 0.0) N = -N;
    float la = radians(kp[2]) + 0.22 * sin(0.12 * T);
    vec3 L = normalize(vec3(sin(la), -cos(la), 0.72));
    float diff = clamp(dot(N, L), 0.0, 1.0);
    float spec = pow(clamp(dot(N, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0, 1.0), 18.0);
    float dEdge = min(min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)), abs(diagVal) * 0.7071);
    float crease = (1.0 - smoothstep(0.0, 0.028 + 1.5 * u, dEdge)) * kp[3];
    float paper = 0.94 + 0.12 * vn(q * 18.0);

    g = (0.08 + 0.72 * diff + 0.28 * spec) * paper + 0.18 * crease * diff;
    a = clamp(smoothstep(peak - 0.35, peak + 0.30, diff) * (0.45 + 0.55 * diff) + 0.30 * crease, 0.0, 1.0);
    hot = 0.45 * spec + 0.22 * crease * smoothstep(0.55, 0.95, diff);
    ink = 0.55 * (1.0 - diff) + 0.25 * crease * (1.0 - diff);
}
`;

