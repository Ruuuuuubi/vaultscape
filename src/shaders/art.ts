/* Styles that look like art: ink, prints and folded paper. */

/* Sumi-e ink wash: traditional East Asian mountain landscape painted in soft
 * graded ink washes on rice paper with atmospheric mist and a distant seal sun. */
export const SUMIE_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / ref.y, wd = ref.x / ref.y;
    vec2 q = rp / ref.y;
    float T = t;
    // Luminous textured washi rice paper ground so ink peaks stand in crisp relief.
    float grainP = 0.88 + 0.16 * fbv(q * 22.0) + 0.08 * vn(q * 70.0);
    float skyMist = 0.36 + 0.32 * smoothstep(0.95, 0.0, q.y);
    g = skyMist * mix(1.0, grainP, kp[3]); a = 0.16 * smoothstep(0.8, 0.0, q.y); ink = 0.04; hot = 0.0;

    // Crisp luminous vermilion/accent seal sun in upper sky.
    if (kp[4] > 0.01) {
        vec2 sd = q - vec2(0.76 * wd, 0.22);
        float sr = 0.062 * kp[4], sl = length(sd + 0.003 * (fbv(q * 28.0) - 0.5));
        float seal = smoothstep(sr + 2.0 * u, sr - 2.0 * u, sl);
        float tex = 0.82 + 0.24 * fbv(sd * 55.0 + 3.0);
        g = mix(g, 0.86 * tex, seal);
        a = mix(a, 1.0, seal);
        hot = mix(hot, 0.32 * tex, seal);
    }

    // Layered sumi-e brush mountain ranges: dark ink crests dissolving into pale valley mist.
    float N = floor(kp[0] + 0.5);
    for (int i = 0; i < 6; i++) {
        float fi = float(i); if (fi >= N) break;
        float f = N > 1.5 ? fi / (N - 1.0) : 1.0;
        float freq = mix(1.5, 2.5, f);
        float X = q.x + 0.010 * T * (0.15 + f);   // the near mountains go past faster
        float n1 = 1.0 - abs(2.0 * fbv(vec2(X * freq + 4.7 * fi, 2.1 + fi)) - 1.0);
        float n2 = fbv(vec2(X * freq * 3.1 + 11.0 * fi, 7.3 + fi));
        float ridge = mix(0.42, 0.84, f) - mix(0.30, 0.22, f) * (n1 * n1 * 0.95 + n2 * 0.25 - 0.10);
        float bleed = 0.004 + 0.018 * kp[5] * (0.4 + 0.6 * fbv(q * 16.0 + fi));
        float dy = q.y - ridge;
        float inM = smoothstep(-bleed, bleed, dy);
        if (inM <= 0.0) continue;
        // Dark ink pooled along top brush stroke, fading softly back into pale mist below.
        float crest = exp(-max(dy, 0.0) * mix(10.0, 15.0, f)) * kp[1];
        float dryBrush = 0.68 + 0.45 * fbv(vec2(X * 18.0 + fi * 4.0, dy * 38.0));
        float mist = kp[2] * smoothstep(0.0, 0.13, dy) * (1.0 - 0.35 * f) * smoothstep(0.22, 0.62, fbv(vec2(q.x * 1.7 - 0.045 * T + 3.0 * fi, q.y * 5.0 + fi)) + 0.8 * dy);
        float peakTone = mix(0.36, 0.06, f) * (1.0 - 0.45 * crest * dryBrush);
        float tone = mix(peakTone, 0.54 * mix(1.0, grainP, kp[3] * 0.5), clamp(mist, 0.0, 0.88));
        g = mix(g, tone, inM);
        a = mix(a, 0.30 * crest + 0.14 * (1.0 - f), inM);
        ink = mix(ink, clamp((0.28 + 0.65 * f) * (1.0 - 0.85 * mist) * (0.65 + 0.45 * crest), 0.0, 0.94), inM);
        hot *= 1.0 - inM;
    }
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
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

    // Unified carved foam SDF: overlapping organic scalloped lobes hugging the breaking arch
    // plus branching curved woodblock claw-fingers curling forward off the breaking lip!
    if (foamAmt > 0.01 && r > rIn - 0.28 && r < rIn + thick + 0.72) {
        float fm = min(foamAmt, 1.35);
        // 1) Continuous scalloped foam crown along the upper breaking arch (s = 0.34 .. 1.0).
        if (ang > 0.30 && ang < maxA + 0.30) {
            float tipZ = smoothstep(0.32, 0.92, s);
            float lob1 = 0.5 + 0.5 * sin(ang * 13.0 - phase * 0.55 + 0.5 * sin(ang * 5.0));
            float lob2 = 0.5 + 0.5 * sin(ang * 25.0 + 1.1);
            float fOut = rIn + thick + (0.04 + 0.18 * lob1 + 0.07 * lob2) * tipZ * fm;
            float fIn = rIn + thick - (0.08 + (0.28 + 0.20 * lob1) * tipZ) * thick * fm;
            float fMid = 0.5 * (fOut + fIn), fHalf = max(0.5 * (fOut - fIn), 0.01);
            float dCrown = (abs(r - fMid) - fHalf) * sc;
            // Smoothly taper off both ends of the arch foam.
            float endA = max(0.44 - ang, ang - (maxA + 0.04));
            if (endA > 0.0) dCrown = length(vec2(max(dCrown, 0.0), endA * rMid * sc));
            dFoam = min(dFoam, dCrown);
        }
        // 2) 9 distinct slender curved woodblock foam fingers fanning off the breaking brow & curling tip.
        for (int c = 0; c < 9; c++) {
            float fc = float(c);
            float tF = fc / 8.0;
            float ca = maxA - 0.88 + 0.96 * tF;
            float cs = clamp((ca + 0.42) / max(maxA + 0.42, 0.5), 0.0, 1.0);
            float crIn = 1.02 - 0.22 * cs * cs;
            float cTh = mix(1.32, 0.24, pow(cs, 0.80)) * (0.88 + 0.12 * sin(cs * 3.14159));
            float radBase = c < 6 ? (crIn + cTh * 0.92) : (crIn + cTh * mix(0.85, 0.20, (fc - 5.5) / 3.0));
            vec2 baseP = vec2(cos(ca), -sin(ca)) * radBase;
            vec2 tang = vec2(-sin(ca), -cos(ca));
            vec2 outN = vec2(cos(ca), -sin(ca));
            float alt = mod(fc, 2.0);
            float sway = 0.06 * sin(phase * 0.7 + fc * 2.1);
            // Distinct alternating finger lengths so individual carved claws read clearly!
            float reach = (0.18 + 0.24 * sin(tF * 2.8 + 0.3) + 0.12 * alt) * fm;
            float spread = mix(0.46, -0.34, tF) + (alt - 0.5) * 0.22 + sway;
            vec2 dirF = normalize(tang + spread * outN);
            vec2 tipP = baseP + dirF * reach;
            // Bend each finger slightly toward the curl direction for an organic claw hook.
            vec2 midP = 0.52 * baseP + 0.48 * tipP + outN * (0.055 * fm * (1.0 - 0.6 * tF));
            float r0 = (0.056 + 0.016 * alt) * fm;
            float r1 = 0.013 * fm;
            float cl = min(clawSeg(dp, baseP, midP, r0, 0.50 * (r0 + r1)), clawSeg(dp, midP, tipP, 0.50 * (r0 + r1), r1)) * sc;
            dFoam = sminW(dFoam, cl, 0.005);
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

