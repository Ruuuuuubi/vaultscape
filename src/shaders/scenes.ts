/* Larger scenes, each drawn from a few simple parts. The time t is never
 * folded back: a fold makes the whole picture jump. */

/* A leaf, a fin or a petal: a lens from p, len long and wid wide. */
const LENS = `
float lens(vec2 d, vec2 p, float turn, float len, float wid, float b) {
    vec2 q = rot(-turn) * (d - p);
    float s = clamp(q.x / len, 0.0, 1.0);
    return smoothstep(b, -b, abs(q.y) - wid * 4.0 * s * (1.0 - s)) * step(0.0, q.x) * step(q.x, len);
}
`;

const TRAINWINDOW = `
// Smooth ridged noise without sharp V-kinks, for natural mountain crests.
float mridge(vec2 p) {
    float n = 2.0 * vn(p) - 1.0;
    return 1.0 - sqrt(n * n + 0.025);
}
// Continuous organic conifer woodland silhouette: uneven clumps and varied heights.
float canopy(vec2 q, float ground, float n, float h, float sd, float bl) {
    // Undulating dense woodland base so trees never read as a picket fence of cones.
    float clump = smoothstep(0.24, 0.72, vn(vec2(q.x * n * 0.16, sd + 2.1)));
    float baseH = h * (0.28 + 0.34 * clump) * (0.55 + 0.45 * vn(vec2(q.x * n * 0.65, sd + 5.7)));
    float jagged = 0.010 * (vn(vec2(q.x * n * 3.8, sd)) - 0.5) * clump;
    float o = smoothstep(-bl, bl, q.y - (ground - baseH + jagged));
    // Occasional taller emergent spruces clustered in irregular groups.
    float x = q.x * n, c = floor(x);
    for (int i = -1; i <= 1; i++) {
        float id = c + float(i), r1 = h3(vec2(id, sd)), r2 = h3(vec2(id, sd + 4.3));
        float grp = vn(vec2(id * 0.22, sd + 9.1));
        if (r1 > 0.55 * grp + 0.18) continue;
        float hh = h * (0.55 + 0.70 * r1) * (0.75 + 0.45 * grp);
        vec2 d = vec2((x - id - 0.18 - 0.64 * r2) / n, q.y - ground + hh) / hh;
        if (d.y < -0.02 || d.y > 1.04 || abs(d.x) > 0.34) continue;
        float y = d.y - 0.35 * abs(d.x);
        float k1 = fract(y * (8.5 + 3.5 * r2) + r1), k2 = fract(y * 14.0 + r2 * 3.0);
        float env = 0.012 + 0.20 * pow(max(y, 0.0), 0.85);
        float w = max(env * (0.50 + 0.50 * k1), env * (0.45 + 0.45 * k2));
        w += 0.030 * y * (vn(vec2(d.x * 32.0 + id, d.y * 22.0 + sd)) - 0.5);
        float m = smoothstep(bl / hh, -bl / hh, abs(d.x) - w) * step(0.0, y) * smoothstep(0.98, 0.90, d.y);
        o = max(o, m);
    }
    return o;
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / ref.y, wd = ref.x / ref.y;
    vec2 q = rp / ref.y;

    // Hint of the carriage window: dark sculpted pillar on the left curving into
    // a slim upper rail and a recessed window sill below; open view to the right.
    float padL = clamp(wd * 0.095, 0.040, 0.150);
    float padT = 0.040, sillY = 0.862;
    float rad = min(0.068, 0.14 * wd);
    vec2 wMin = vec2(padL, padT), wMax = vec2(wd + 0.40, sillY);
    vec2 wC = 0.5 * (wMin + wMax), wH = 0.5 * (wMax - wMin) - rad;
    vec2 wQ = abs(q - wC) - wH;
    float dWin = length(max(wQ, 0.0)) + min(max(wQ.x, wQ.y), 0.0) - rad;
    float inGlass = smoothstep(u, -u, dWin);

    float mx = clamp(kp[0] * wd, padL + 0.08, wd - 0.06);
    vec2 moonP = vec2(mx, 0.240);
    g = 0.02; a = 0.14; ink = 0.85; hot = 0.0; lamp = 0.0; c2 = 0.0;

    // Outside night landscape (skip pixels hidden behind the opaque carriage wall).
    if (dWin < 0.015) {
        vec2 qo = q;
        qo.y += 0.0009 * sin(1.25 * t) + 0.0004 * sin(2.85 * t);   // subtle bogie rhythm
        vec2 md = qo - moonP;
        float mt, ml = length(md), halo = exp(-3.1 * ml), disc = moonDisc(md, 0.055, u, mt);
        float cl = fbv(vec2(qo.x * 1.1 + 0.006 * t, qo.y * 4.0 + 1.3));
        float cl2 = vn(vec2(qo.x * 2.6 + 0.010 * t, qo.y * 7.5 + 4.1));
        float veil = smoothstep(0.38, 0.78, 0.7 * cl + 0.3 * cl2) * smoothstep(0.66, 0.16, qo.y);
        float st = sky(qo + vec2(0.0006 * t, 0.0), u, 0.44 * kp[1]) * (1.0 - 0.85 * veil) * smoothstep(0.58, 0.14, qo.y);
        float sg = 0.032 + 0.12 * smoothstep(0.08, 0.60, qo.y) + 0.27 * halo + st + veil * (0.035 + 0.17 * halo);
        float sa = 0.28 + 0.54 * halo;
        float sh = 0.66 * mt * disc * (1.0 - 0.48 * veil);
        float sk = 0.18 * smoothstep(0.45, 0.05, qo.y) * (1.0 - min(1.0, 2.0 * halo));
        sg = mix(sg, 0.88 * mt, disc * (1.0 - 0.48 * veil));
        float sl = 0.0;

        // Band 0: far mountain range with smooth ridged crests and true directional moonlight.
        float x0 = qo.x + 0.005 * t + 4.8;
        float h0a = mridge(vec2(x0 * 0.92, 2.1)) * 0.56 + mridge(vec2(x0 * 2.1 + 3.4, 5.7)) * 0.30 + vn(vec2(x0 * 5.2, 8.1)) * 0.14;
        float h0b = mridge(vec2((x0 + 0.030) * 0.92, 2.1)) * 0.56 + mridge(vec2((x0 + 0.030) * 2.1 + 3.4, 5.7)) * 0.30 + vn(vec2((x0 + 0.030) * 5.2, 8.1)) * 0.14;
        float top0 = 0.590 - 0.185 * h0a;
        vec2 n0 = normalize(vec2((h0b - h0a) * 0.185, 0.030));
        vec2 l0 = normalize(vec2(moonP.x - qo.x, top0 - moonP.y));
        float lit0 = clamp(dot(n0, l0) * 0.85 + 0.20, 0.0, 1.0) * (0.30 + 0.70 * halo);
        // Subtle secondary ridge relief inside the mountain face catching moonlight.
        float faceR = vn(vec2(x0 * 4.5 + qo.y * 2.0, qo.y * 8.0)) - vn(vec2(x0 * 4.5 + qo.y * 2.0 + 0.14 * l0.x, qo.y * 8.0));
        float d0 = qo.y - top0, m0 = smoothstep(-u, 1.5 * u, d0);
        float ridgeRim = exp(-max(d0, 0.0) * 28.0) * (0.28 + 0.72 * halo);
        float mist0 = 0.12 * smoothstep(0.015, 0.12, d0) * (0.5 + 0.5 * vn(vec2(x0 * 1.5, qo.y * 5.0)));
        float mTone0 = 0.068 + 0.115 * lit0 * (0.72 + 0.9 * max(faceR, 0.0)) + 0.075 * ridgeRim + mist0;
        sg = mix(sg, mTone0, m0);
        sa = mix(sa, 0.40, m0); sh *= 1.0 - m0; sk = mix(sk, 0.36 * (1.0 - 0.55 * lit0) * (1.0 - 1.5 * mist0), m0);

        // Band 1: wooded foothills meeting a calm moonlit river valley.
        float x1 = qo.x + 0.017 * t + 12.6;
        float top1 = 0.640 - 0.060 * fbv(vec2(x1 * 1.05, 7.3)) - 0.016 * vn(vec2(x1 * 3.4, 1.9));
        float d1 = qo.y - top1, m1 = smoothstep(-u, 1.6 * u, d1);
        m1 = max(m1, canopy(vec2(x1, qo.y), top1 + 0.010, 15.0, 0.056, 3.0, 1.2 * u));
        float mist1 = 0.085 * smoothstep(0.0, 0.07, d1) * (0.5 + 0.5 * vn(vec2(x1 * 2.0, qo.y * 6.5)));
        sg = mix(sg, 0.048 + 0.058 * exp(-max(d1, 0.0) * 26.0) * halo + mist1, m1);
        sa = mix(sa, 0.28, m1); sh *= 1.0 - m1; sk = mix(sk, 0.50 * (1.0 - 1.8 * mist1), m1);

        // Quiet valley lake/river with broken moonlight shimmer and dark banks.
        float lakeTop = 0.668 + 0.010 * vn(vec2(x1 * 1.2, 4.2));
        float lakeBot = 0.768 + 0.012 * vn(vec2(x1 * 1.4, 9.5));
        float wy = qo.y - lakeTop;
        float inLake = smoothstep(-u, 2.0 * u, wy) * smoothstep(u, -2.0 * u, qo.y - lakeBot);
        if (inLake > 0.001) {
            float z = 0.055 / (max(wy, 0.0) + 0.016);
            float wv = vn(vec2(x1 * 5.5, z * 10.0 + 0.22 * t)) * 0.58 + 0.42 * vn(vec2(x1 * 16.0, z * 22.0 - 0.30 * t));
            float moonPath = exp(-pow2((qo.x - moonP.x) / (0.048 + 0.58 * max(wy, 0.0)))) * smoothstep(0.38, 0.78, wv);
            float shoreMist = exp(-max(wy, 0.0) * 26.0) * (0.045 + 0.065 * halo);
            float lTone = 0.042 + shoreMist + 0.038 * halo + 0.29 * moonPath;
            sg = mix(sg, lTone, inLake); sa = mix(sa, 0.45, inLake);
            sk = mix(sk, 0.54 * (1.0 - min(1.0, 1.8 * moonPath)), inLake);
            sh = mix(sh, 0.16 * moonPath, inLake);
        }

        // Far shore village clusters: tiny dark house silhouettes, warm windows & lake glint.
        if (kp[2] > 0.01 && qo.y > 0.60 && qo.y < 0.77) {
            float vn0 = 14.0, cell = floor(x1 * vn0);
            for (int k = -1; k <= 1; k++) {
                float id = cell + float(k), hh = h3(vec2(id, 41.0)), r2 = h3(vec2(id, 19.3));
                float hx = (id + 0.18 + 0.64 * h3(vec2(id, 3.7))) / vn0;
                // Distinct clustered villages separated by dark stretches of shore.
                float village = smoothstep(0.42, 0.68, vn(vec2(hx * 0.78 + 1.8, 62.0)));
                if (hh > 0.76 * kp[2] * village) continue;
                float onShore = step(0.32, r2);
                float hy = onShore > 0.5 ? (lakeTop - 0.001 - 0.005 * h3(vec2(id, 9.3))) : (top1 + 0.010 + 0.018 * h3(vec2(id, 9.3)));
                vec2 o = vec2(x1 - hx, qo.y - hy);
                // Tiny pitched-roof dark cottage silhouette.
                float hw = 0.0068 + 0.003 * r2, hht = 0.0046 + 0.002 * hh;
                float body = max(abs(o.x) - hw, abs(o.y + hht) - hht);
                float roof = max(abs(o.x) * 0.65 - (o.y + 2.0 * hht + 0.0042), o.y + 1.8 * hht);
                float house = smoothstep(u, -u, min(body, roof));
                sg = mix(sg, 0.025, house); sk = mix(sk, 0.76, house);
                // One or two tiny warm lamp windows inside the cottage.
                float rw = 0.0015 + 0.0006 * r2;
                float w1 = smoothstep(rw + u, rw - 0.5 * u, max(abs(o.x - 0.0025), abs(o.y + hht * 0.9) * 1.1));
                float w2 = step(0.38, hh) * smoothstep(rw + u, rw - 0.5 * u, max(abs(o.x + 0.0025), abs(o.y + hht * 0.9) * 1.1));
                float win = max(w1, w2);
                float gl = exp(-length(o + vec2(0.0, hht)) / 0.0095) * 0.24;
                // Broken warm reflection strictly inside the lake surface below shore cottages.
                float rdy = qo.y - lakeTop;
                float refl = onShore * inLake * step(0.0, rdy) * exp(-pow2(o.x / (0.0026 + 0.032 * rdy))) * exp(-rdy * 28.0) * (0.35 + 0.65 * vn(vec2(x1 * 28.0, rdy * 240.0 - 0.4 * t))) * 0.55;
                float wAmt = max(max(win, gl), refl);
                sg = max(sg, 0.55 * wAmt); sl = max(sl, 0.90 * wAmt); sk *= 1.0 - min(1.0, wAmt);
            }
        }

        // Band 2: near dark wooded bank rushing past faster, framing the valley lake.
        float x2 = qo.x + 0.068 * t + 23.4;
        float top2 = 0.766 - 0.030 * fbv(vec2(x2 * 0.75, 11.2));
        float d2 = qo.y - top2, m2 = smoothstep(-u, 2.4 * u, d2);
        m2 = max(m2, canopy(vec2(x2, qo.y), top2 + 0.012, 7.2, 0.092, 9.0, 2.5 * u));
        float rim2 = exp(-max(d2, 0.0) * 30.0) * 0.045 * halo;
        sg = mix(sg, 0.028 + rim2, m2); sa = mix(sa, 0.20, m2); sh *= 1.0 - m2; sl *= 1.0 - m2; sk = mix(sk, 0.74, m2);

        // Occasional closer trackside farm/crossing cottage on the near bank.
        if (kp[2] > 0.01 && qo.y > 0.74 && qo.y < 0.84) {
            float vn1 = 3.2, cell = floor(x2 * vn1);
            for (int k = -1; k <= 1; k++) {
                float id = cell + float(k), hh = h3(vec2(id, 71.0));
                float hx = (id + 0.25 + 0.50 * h3(vec2(id, 5.1))) / vn1;
                if (hh > 0.26 * kp[2]) continue;
                float ly = top2 + 0.014 + 0.016 * h3(vec2(id, 17.0));
                vec2 o = vec2(x2 - hx, qo.y - ly);
                float rw = 0.0028;
                float wPair = max(smoothstep(rw + u, rw - u, max(abs(o.x - 0.005), abs(o.y) * 1.15)),
                                  smoothstep(rw + u, rw - u, max(abs(o.x + 0.005), abs(o.y) * 1.15)));
                float gl = exp(-length(o * vec2(0.85, 1.15)) / 0.015) * 0.26;
                float lit = max(wPair, gl);
                sg = max(sg, 0.60 * lit); sl = max(sl, 0.90 * lit); sk *= 1.0 - min(1.0, lit);
            }
        }

        // Band 3: near moonlit embankment rushing past just above the sill.
        float x3 = qo.x + 0.175 * t + 41.0;
        float top3 = 0.818 - 0.012 * vn(vec2(x3 * 0.85, 14.0)) - 0.005 * vn(vec2(x3 * 2.6, 3.0));
        float d3 = qo.y - top3, m3 = smoothstep(-2.0 * u, 3.5 * u, d3);
        float streak = vn(vec2(x3 * 2.6, qo.y * 44.0)) * 0.6 + 0.4 * vn(vec2(x3 * 8.0, qo.y * 92.0));
        float slopeEdge = exp(-max(d3, 0.0) * 34.0) * (0.045 + 0.065 * halo);
        sg = mix(sg, 0.025 + 0.055 * streak * (0.45 + 0.55 * halo) + slopeEdge, m3);
        sa = mix(sa, 0.20, m3); sh *= 1.0 - m3; sl *= 1.0 - m3; sk = mix(sk, 0.78 * (1.0 - 0.38 * streak), m3);

        // Passing railway poles & twin sagging overhead wires (fastest parallax).
        if (kp[3] > 0.01) {
            float V = 0.21, sp = 1.85;
            float X = qo.x + mod(V * t + 0.85, sp);
            float c = fract(X / sp) - 0.5, bl = u + 0.0040;
            float sag = 0.044 * (1.0 - 4.0 * c * c), wire = 0.0, wireGlint = 0.0;
            for (int i = 0; i < 2; i++) {
                float wy0 = qo.y - (0.310 + 0.042 * float(i)) - sag * (i == 0 ? 1.0 : 0.72);
                wire = max(wire, 1.0 - smoothstep(0.55 * u, 1.8 * u, abs(wy0)));
                wireGlint = max(wireGlint, 1.0 - smoothstep(0.4 * u, 1.4 * u, abs(wy0 + 0.8 * u)));
            }
            float e = (0.5 - abs(c)) * sp;
            float tap = 0.0062 + 0.0030 * smoothstep(0.26, 0.85, qo.y);
            float pole = smoothstep(tap + bl, tap - bl, e) * smoothstep(0.258, 0.266, qo.y);
            float arm1 = smoothstep(0.050 + bl, 0.050 - bl, e) * smoothstep(0.0038 + u, 0.0038 - u, abs(qo.y - 0.310));
            float arm2 = smoothstep(0.040 + bl, 0.040 - bl, e) * smoothstep(0.0034 + u, 0.0034 - u, abs(qo.y - 0.352));
            float ins = smoothstep(0.0038 + bl, 0.0018, abs(e - 0.042)) * smoothstep(0.0065 + u, 0.0028, abs(qo.y - 0.303));
            pole = max(pole, max(max(arm1, arm2), ins));
            float line = max(0.72 * wire, pole) * kp[3];
            sg = mix(sg, 0.018 + 0.055 * wireGlint * halo, line);
            sa *= 1.0 - line; sh *= 1.0 - line; sl *= 1.0 - line; sk = mix(sk, 0.84, line);
        }

        // Subtle reflection of the cabin reading lamp in the double-pane glass
        // near the left pillar, leaving the middle sky calm behind the note text.
        vec2 lampC = vec2(padL + 0.088 * min(wd, 1.35), padT + 0.165);
        float refl = 0.0;
        for (int g2 = 0; g2 < 2; g2++) {
            float fg2 = float(g2);
            vec2 dl = q - lampC - vec2(0.0085, 0.0045) * fg2;
            // Small trapezoid lampshade glowing warmly inside, brighter at its open bottom rim.
            float shW = 0.015 + 0.36 * clamp(dl.y + 0.016, 0.0, 0.036);
            float inShade = smoothstep(0.0035, 0.0, abs(dl.x) - shW) * smoothstep(-0.020, -0.014, dl.y) * smoothstep(0.022, 0.016, dl.y);
            float rimGlow = exp(-pow2((dl.y - 0.016) / 0.0052)) * exp(-pow2(dl.x / 0.023));
            // Faint slim hanging stem up toward the carriage ceiling so the shade feels anchored.
            float stem = smoothstep(0.0028, 0.0008, abs(dl.x)) * smoothstep(-0.016, -0.022, dl.y) * smoothstep(-0.17, -0.03, dl.y) * 0.045;
            // Soft downward warm light cone cast inside the compartment reflection.
            float dyC = max(dl.y - 0.014, 0.0);
            float cone = smoothstep(0.0, 0.024, dl.y) * exp(-pow2(dl.x / (0.026 + 0.42 * dyC))) * exp(-dyC * 5.2);
            float wt = g2 == 0 ? 1.0 : 0.30;
            refl += wt * (0.14 * inShade * (0.55 + 0.45 * smoothstep(-0.016, 0.016, dl.y)) + 0.22 * rimGlow + 0.095 * cone + stem);
        }
        // Very subtle warm interior glass bounce along the left reveal and bottom sill.
        float edgeBounce = exp(-max(q.x - padL, 0.0) * 11.0) * exp(-pow2((q.y - (padT + 0.28)) / 0.36)) * 0.052
                         + exp(-max(sillY - q.y, 0.0) * 28.0) * 0.030;
        float glassGlow = (refl + edgeBounce) * (0.98 + 0.02 * sin(0.55 * t));
        sg += 0.25 * glassGlow;
        sl = max(sl, 0.54 * glassGlow);
        sk *= 1.0 - min(0.58, 1.2 * glassGlow);

        g = sg; a = sa; hot = sh; ink = sk; lamp = sl;
    }

    // Carriage interior frame, rubber gasket, beveled reveal & cleanly joined bottom sill.
    if (inGlass < 0.999) {
        float fm = 1.0 - inGlass;
        // Black rubber gasket immediately hugging the glass, then slim brushed metallic reveal.
        float gasket = smoothstep(0.012 + u, 0.012 - u, dWin) * smoothstep(-u, u, dWin);
        float bevel = smoothstep(0.026 + u, 0.026 - u, dWin) * smoothstep(0.010, 0.014, dWin);
        // Moonlight catching the right-facing reveal of the left pillar and the top of the sill.
        float moonCatch = (smoothstep(padL + 0.02, padL - 0.02, q.x) * step(q.y, sillY) * 0.65
                        + smoothstep(sillY, sillY + 0.035, q.y) * smoothstep(sillY + 0.08, sillY + 0.02, q.y) * 0.90)
                        * exp(-abs(q.x - moonP.x) * 1.0);
        // Window sill sits cleanly below the bottom gasket and butts crisply into the vertical pillar.
        float sillTop = sillY + 0.024;
        float sillBot = sillY + 0.068;
        float pastPillar = smoothstep(padL - 0.014 - u, padL - 0.014 + 2.0 * u, q.x);
        float onSill = smoothstep(sillTop - u, sillTop + 2.0 * u, q.y) * smoothstep(sillBot + u, sillBot - u, q.y) * pastPillar;
        float sillSlope = smoothstep(sillBot, sillTop, q.y);
        float sillLip = exp(-pow2((q.y - (sillBot - 0.002)) / 0.0042)) * pastPillar;
        float pillarJoint = exp(-pow2((q.x - (padL - 0.014)) / 0.0035)) * step(sillTop - 0.005, q.y);
        // Sculpted left carriage pillar running full height from ceiling to floor.
        float onPillar = smoothstep(padL - 0.010, padL - 0.018, q.x);
        float pillarRound = onPillar * sin(clamp(q.x / max(padL - 0.014, 0.01), 0.0, 1.0) * 3.14159);
        float seam = onPillar * (1.0 - smoothstep(0.6 * u, 2.0 * u, abs(q.x - padL * 0.28))) * 0.30;
        // Subtle dark upper roller-blind lip tucked along the very top of the window frame.
        float blindBar = smoothstep(padT - 0.008, padT - 0.014, q.y) * smoothstep(padT - 0.028, padT - 0.022, q.y) * pastPillar;
        float grainF = 0.5 + 0.5 * vn(vec2(q.x * 160.0, q.y * 28.0));

        // Warm light from the interior reading lamp grazing the left sill & gently warming the pillar.
        float cabWarm = (0.34 * onSill * (0.40 + 0.60 * sillSlope) * exp(-pow2((q.x - (padL + 0.14 * wd)) / max(0.42 * wd, 0.20)))
                      + 0.10 * pillarRound * exp(-pow2((q.y - 0.25) / 0.35)) + 0.20 * sillLip) * 0.44 * (1.0 - gasket);

        float fg = 0.022 + 0.010 * grainF
                 + 0.062 * bevel * (0.35 + 0.85 * moonCatch)
                 + 0.068 * onSill * (0.35 + 0.65 * sillSlope) * (0.45 + 0.75 * moonCatch)
                 + 0.088 * sillLip * (0.5 + 0.6 * moonCatch)
                 + 0.030 * pillarRound + 0.025 * blindBar - 0.016 * seam - 0.018 * pillarJoint;
        fg *= 1.0 - 0.58 * gasket;
        float fk = clamp(0.86 - 0.34 * bevel - 0.30 * sillLip - 0.22 * onSill * sillSlope + 0.10 * gasket + 0.08 * pillarJoint, 0.34, 0.93);
        float fa = 0.22 + 0.28 * moonCatch * (bevel + onSill);

        g = mix(g, fg, fm);
        a = mix(a, fa, fm);
        ink = mix(ink, fk, fm);
        hot *= inGlass;
        lamp = mix(lamp, cabWarm, fm);
    }
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

/* Drift ice: aerial Arctic sea-ice pack — flat pale tabular plates fracturing across
 * narrow dark leads into multi-scale puzzle-fitting floes, calved angular fragments,
 * and fine pale brash-ice chips collecting in the channels. */
const DRIFTICE = `
float sminIce(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
}
// Exact seamless 4x4 shifted-window Voronoi (zero seams for jitter <= 0.88, zero grid rows!).
// Returns x: edge distance, y: cell hash, z: sun-facing outward normal dot; outputs cell center in cellCtr.
vec3 iceVoro4(vec2 q, float jitter, float cornerK, float driftT, out vec2 cellCtr) {
    vec2 n = floor(q), f = fract(q);
    vec2 lo = step(0.5, f) - 2.0;
    vec2 mg = vec2(0.0), mr = vec2(0.0), mo = vec2(0.0);
    float md = 9.0;
    for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) {
        vec2 k = lo + vec2(float(i), float(j)), cid = n + k;
        vec2 o = 0.5 + jitter * (vec2(h3(cid + 1.3), h3(cid + 8.7)) - 0.5)
               + 0.012 * vec2(sin(driftT + 6.283 * h3(cid + 4.1)), cos(driftT * 0.8 + 6.283 * h3(cid + 9.2)));
        vec2 r = k + o - f;
        float d = dot(r, r);
        if (d < md) { md = d; mr = r; mg = k; mo = o; }
    }
    float e = 9.0, litE = 0.0;
    vec2 sunDir = normalize(vec2(-0.74, -0.67));   // Low Arctic sun from upper-left.
    for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) {
        vec2 k = lo + vec2(float(i), float(j)), cid = n + k;
        vec2 o = 0.5 + jitter * (vec2(h3(cid + 1.3), h3(cid + 8.7)) - 0.5)
               + 0.012 * vec2(sin(driftT + 6.283 * h3(cid + 4.1)), cos(driftT * 0.8 + 6.283 * h3(cid + 9.2)));
        vec2 r = k + o - f;
        if (dot(mr - r, mr - r) > 1e-5) {
            vec2 nrm = normalize(r - mr);
            float ed = dot(0.5 * (mr + r), nrm);
            if (ed < e) litE = dot(nrm, sunDir);
            e = sminIce(e, ed, cornerK);
        }
    }
    cellCtr = n + mg + mo;
    return vec3(e, h3(n + mg + 3.1), litE);
}
// Fast seamless 1-ring Voronoi (jitter <= 0.54 guarantees exact continuity) for small fragments & brash chips.
vec3 iceVoro1(vec2 q, float jitter, float cornerK, float driftT) {
    vec2 n = floor(q), f = fract(q), mg = vec2(0.0), mr = vec2(0.0);
    float md = 9.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
        vec2 k = vec2(float(i), float(j)), cid = n + k;
        vec2 o = 0.5 + jitter * (vec2(h3(cid + 2.1), h3(cid + 7.9)) - 0.5)
               + 0.010 * vec2(sin(driftT + 6.283 * h3(cid + 5.3)), cos(driftT * 0.7 + 6.283 * h3(cid + 11.1)));
        vec2 r = k + o - f;
        float d = dot(r, r);
        if (d < md) { md = d; mr = r; mg = k; }
    }
    float e = 9.0, litE = 0.0;
    vec2 sunDir = normalize(vec2(-0.74, -0.67));
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
        vec2 k = mg + vec2(float(i), float(j)), cid = n + k;
        vec2 o = 0.5 + jitter * (vec2(h3(cid + 2.1), h3(cid + 7.9)) - 0.5)
               + 0.010 * vec2(sin(driftT + 6.283 * h3(cid + 5.3)), cos(driftT * 0.7 + 6.283 * h3(cid + 11.1)));
        vec2 r = k + o - f;
        if (dot(mr - r, mr - r) > 1e-5) {
            vec2 nrm = normalize(r - mr);
            float ed = dot(0.5 * (mr + r), nrm);
            if (ed < e) litE = dot(nrm, sunDir);
            e = sminIce(e, ed, cornerK);
        }
    }
    return vec3(e, h3(n + mg + 4.7), litE);
}
// Winding natural Arctic open-water lead field in drifting world space.
float leadMask(vec2 p) {
    float n1 = fbv(p * 0.56 + vec2(2.35, 1.15));
    float ridge = abs(n1 - 0.50) * 2.0;
    return 1.0 - smoothstep(0.06, 0.34, ridge);
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / max(ref.y, 1.0);
    float lightPage = step(0.5, dot(base, vec3(0.3333)));
    // Glacial slow polar pack drift.
    vec2 q0 = rp / max(ref.y, 1.0) + vec2(0.0012, 0.00045) * t;
    float sc = max(kp[0], 1.5);
    float gapK = clamp(kp[1], 0.08, 2.5);
    float shelfK = kp[2];
    float snowK = kp[3];

    // Continuous shared warp: opposing coastlines interlock 100% across channels while keeping crisp brittle facets.
    vec2 w1 = vec2(fbv(q0 * 1.45 + 1.3), fbv(q0 * 1.45 + 8.7)) - 0.5;
    vec2 w2 = vec2(vn(q0 * 5.6 + 3.1), vn(q0 * 5.6 + 11.4)) - 0.5;
    vec2 w3 = vec2(vn(q0 * 19.0), vn(q0 * 19.0 + 7.2)) - 0.5;
    vec2 qw = q0 + 0.105 * w1 + 0.022 * w2 + 0.0055 * w3;
    // Tiny brittle fracture micro-roughness along broken plate cliffs.
    float jag = 0.0018 * (vn(q0 * 38.0 + 2.4) - 0.5);

    // Rotated lattice matrices destroy any grid/waffle alignment.
    mat2 R1 = mat2(0.8660, 0.5000, -0.5000, 0.8660);
    mat2 R2 = mat2(0.5403, -0.8415, 0.8415, 0.5403);
    mat2 R3 = mat2(-0.4161, 0.9093, -0.9093, -0.4161);
    mat2 R4 = mat2(0.2837, -0.9589, 0.9589, 0.2837);

    // 1) Tier 1: Giant tabular sea-ice pack sheets (4x4 exact Voronoi, irregular natural polygons).
    float s1 = sc * 0.30;
    vec2 c1Raw;
    vec3 v1 = iceVoro4(R1 * qw * s1 + vec2(1.7, 3.2), 0.78, 0.024, 0.0025 * t, c1Raw);
    vec2 c1World = ((c1Raw - vec2(1.7, 3.2)) / s1) * R1;
    float lead1 = leadMask(c1World);
    float gapVar1 = 0.0036 + 0.0050 * vn(qw * 1.8 + 4.1) + 0.0072 * leadMask(qw);
    float gap1 = gapVar1 * gapK;
    float d1 = v1.x / s1 - gap1 + jag;

    // 2) Tier 2 & 3: Evaluated ONLY inside fractured Tier 1 sheets & open leads.
    bool keepGiant = (lead1 < 0.36 && v1.y < 0.44);
    float dPlate = d1;
    float sunEdge = v1.z;
    float plateHash = v1.y;
    float dissolved = 0.0;

    if (!keepGiant) {
        float s2 = sc * 0.82;
        vec2 c2Raw;
        vec3 v2 = iceVoro4(R2 * qw * s2 + vec2(6.4, 2.9), 0.76, 0.026, 0.004 * t, c2Raw);
        vec2 c2World = ((c2Raw - vec2(6.4, 2.9)) / s2) * R2;
        float lead2 = leadMask(c2World);
        float gapVar2 = 0.0024 + 0.0034 * vn(qw * 3.6 + 8.2) + 0.0052 * leadMask(qw);
        float gap2 = gapVar2 * gapK;

        bool inOpenLead = (lead1 > 0.54 || (lead2 > 0.60 && v1.y > 0.44));
        bool t2Dissolve = inOpenLead && (v2.y < 0.66);
        bool t2ToSmall = t2Dissolve && (v2.y > 0.30);

        if (t2Dissolve) {
            dPlate = -0.35;
            dissolved = 1.0;
            // 3) Tier 3: Small angular calved floes breaking off into the open lead!
            if (t2ToSmall && d1 > -0.025) {
                float s3 = sc * 2.15;
                vec3 v3 = iceVoro1(R3 * qw * s3 + vec2(11.2, 5.7), 0.54, 0.024, 0.005 * t);
                float gap3 = (0.0028 + 0.0030 * vn(qw * 7.2 + 1.5)) * gapK;
                if (v3.y > 0.50) {
                    float d3 = v3.x / s3 - gap3 + jag * 0.7;
                    float env3 = min(d1, v2.x / s2 - gap2 * 0.9);
                    float d3Clip = min(d3, env3);
                    if (d3Clip > -0.03) {
                        dPlate = d3Clip;
                        sunEdge = (d3 < env3) ? v3.z : v1.z;
                        plateHash = v3.y;
                        dissolved = 0.0;
                    }
                }
            }
        } else {
            float d2 = v2.x / s2 - gap2 + jag;
            dPlate = min(d1, d2);
            sunEdge = (d2 < d1) ? v2.z : v1.z;
            plateHash = fract(v1.y * 0.45 + v2.y * 0.73);
        }
    }

    // 4) Tier 4: Pale angular brash-ice chips & crumbs gathering along narrow channels & slender wind-herded drift ribbons,
    // leaving calm clean pockets of dark open polar water between ribbons!
    float crumbMask = 0.0, crumbTone = 0.66, crumbEdgeLit = 0.0, brashDust = 0.0;
    if (dPlate < 0.002) {
        // Strong accumulation strictly right along narrow channel walls & broken plate coastlines.
        float narrowChan = smoothstep(-0.024, -0.001, dPlate) * (1.0 - dissolved);
        float coastHug = max(narrowChan, smoothstep(-0.042, 0.003, d1) * dissolved * 0.78);
        // Distinct slender curved wind-drifted brash ribbons with wide calm open-water gaps between them.
        float streamN = fbv(q0 * 2.6 + vec2(0.0015 * t, 4.3) + 0.32 * w1);
        float brashStream = smoothstep(0.60, 0.80, streamN) * smoothstep(-0.18, -0.003, d1);
        float packDensity = clamp(0.76 * coastHug + 0.62 * brashStream, 0.0, 0.90);

        if (packDensity > 0.04) {
            vec2 cw = q0 + 0.060 * w1 + 0.022 * w2 + 0.006 * w3;
            float s4 = sc * 4.4;
            vec3 v4 = iceVoro1(R4 * cw * s4 + vec2(3.7, 9.4), 0.54, 0.018, 0.005 * t);
            float h4b = fract(v4.y * 13.73);
            float chipShrink = (0.0085 + 0.016 * h4b * h4b) / (0.72 + 0.28 * gapK);
            float dChip = v4.x / s4 - chipShrink + jag * 0.5;
            float hasChip = step(1.0 - packDensity * 0.64, v4.y);
            float chipMask = smoothstep(-1.0 * u, 1.0 * u, dChip) * hasChip * smoothstep(0.001, -0.002, dPlate);

            // Fine broken crumbs tucked into narrow puzzle cracks & along the brash ribbon cores.
            float s5 = sc * 9.8;
            vec3 v5 = iceVoro1(R1 * (cw + 0.010 * w2) * s5 + vec2(8.1, 2.3), 0.54, 0.022, 0.007 * t);
            float h5b = fract(v5.y * 17.31);
            float dCrum = v5.x / s5 - (0.0044 + 0.0060 * h5b);
            float crumProb = clamp(0.74 * coastHug + 0.54 * brashStream, 0.0, 0.86);
            float crumMask = smoothstep(-0.9 * u, 0.9 * u, dCrum) * step(1.0 - crumProb * 0.66, v5.y) * smoothstep(0.001, -0.0015, dPlate);

            crumbMask = clamp(max(chipMask, crumMask * 0.90), 0.0, 1.0);
            crumbTone = chipMask > crumMask ? (0.64 + 0.12 * h4b) : (0.68 + 0.12 * h5b);
            crumbEdgeLit = chipMask > crumMask ? smoothstep(1.8 * u, 0.0, max(dChip, 0.0)) * smoothstep(-0.2, 0.7, v4.z) : 0.0;
            brashDust = smoothstep(0.58, 0.84, vn(cw * sc * 18.0 + 3.4)) * brashStream * 0.22 * (1.0 - crumbMask);
        }
    }

    float isPlate = smoothstep(-1.0 * u, 1.0 * u, dPlate);
    float isIce = clamp(max(isPlate, crumbMask), 0.0, 1.0);
    float floeHash = isPlate > 0.5 ? plateHash : crumbTone;

    // --- DEEP DARK POLAR SEA (unmistakably darker than ALL ice on BOTH dark and light pages!) ---
    float swell = 0.62 * vn(q0 * 16.0 + vec2(0.018, -0.008) * t) + 0.38 * vn(q0 * 36.0 - vec2(0.012, 0.014) * t);
    float realEdge = (1.0 - dissolved) * (1.0 - isIce);
    float shelf = exp(min(dPlate, 0.0) * 260.0) * (0.58 + 0.42 * vn(q0 * 30.0 + 4.1)) * shelfK * realEdge;
    float waterShadow = exp(min(dPlate, 0.0) * 190.0) * smoothstep(-0.12, -0.82, sunEdge) * realEdge;

    float wDarkG = 0.016 + 0.020 * swell + 0.18 * shelf + 0.08 * brashDust - 0.010 * waterShadow;
    float wLightG = 0.96 - 0.05 * swell - 0.14 * shelf - 0.14 * brashDust + 0.04 * waterShadow;
    float sg = mix(max(wDarkG, 0.010), clamp(wLightG, 0.68, 0.98), lightPage);
    float sa = mix(0.28 + 0.44 * shelf + 0.18 * brashDust, 0.48 + 0.18 * shelf, lightPage);
    float sk = mix(clamp(0.92 * (1.0 - 0.78 * shelf - 0.35 * brashDust) + 0.06 * waterShadow, 0.0, 0.95), 0.70 * (1.0 - 0.45 * shelf), lightPage);
    float sh = mix(0.0, clamp(0.84 * (1.0 - 0.48 * shelf - 0.42 * brashDust) + 0.10 * waterShadow, 0.38, 0.94), lightPage);

    // --- FLAT PALE TABULAR SEA ICE (crisp matte flat snow-ice slabs, thin bright broken rim, ZERO pebble shoulder!) ---
    if (isIce > 0.001) {
        vec2 snBroad = R1 * q0 * vec2(4.2, 9.5) + floeHash * 17.0;
        vec2 snFine = R2 * q0 * vec2(22.0, 38.0) + floeHash * 31.0;
        float drift0 = fbv(snBroad) - 0.5;
        float drift1 = fbv(snBroad + vec2(0.09, 0.06)) - 0.5;
        float grainN = (vn(snFine) - 0.5) * 0.65 + (vn(snFine * 2.1 + 5.3) - 0.5) * 0.35;
        float snowTex = ((drift0 - drift1) * 0.11 + drift0 * 0.055 + grainN * 0.048) * snowK;

        float baseTone = isPlate > 0.5 ? (0.68 + 0.09 * floeHash) : (0.62 + 0.12 * floeHash);
        float rimZone = smoothstep(2.0 * u + 0.0006, 0.0, max(dPlate, 0.0)) * isPlate;
        float litRim = rimZone * (0.18 + 0.82 * smoothstep(-0.22, 0.72, sunEdge)) + crumbEdgeLit * 0.45;
        float leeEdge = rimZone * smoothstep(-0.18, -0.82, sunEdge);

        float iceDarkG = clamp(baseTone + snowTex + 0.24 * litRim - 0.05 * leeEdge, 0.48, 0.96);
        float iceLightG = clamp(0.20 - 0.07 * floeHash - snowTex * 0.55 - 0.16 * litRim + 0.24 * leeEdge, 0.015, 0.40);

        sg = mix(sg, mix(iceDarkG, iceLightG, lightPage), isIce);
        sa = mix(sa, mix(0.09 + 0.05 * (1.0 - floeHash), 0.22 + 0.08 * (1.0 - floeHash), lightPage), isIce);
        sh = mix(sh, mix(clamp(0.18 + 0.12 * smoothstep(0.66, 0.84, iceDarkG) + 0.54 * litRim, 0.0, 0.82), 0.14 * leeEdge, lightPage), isIce);
        sk *= 1.0 - isIce;
    }

    g = clamp(sg, 0.0, 0.98);
    a = clamp(sa * mix(1.35, 0.6, peak), 0.0, 1.0);
    c2 = clamp(shelf * 0.68 + brashDust * 0.38, 0.0, 0.78);
    hot = clamp(sh, 0.0, 0.94);
    ink = clamp(sk, 0.0, 0.95);
    wh = 0.94;
    g *= mix(0.58, 1.0, lightPage);   // Quiet ice on a dark page.
}
`;

const WATERFALL = `
// Dense natural mountain woodland canopy perched along rocky cliff shoulders (organic multi-crown clusters, zero cone cutouts).
float wfWoodland(vec2 q, float lipY, float sd, float maxH, float u) {
    float c1 = fbv(vec2(q.x * 2.4 + sd, 1.7));
    float c2 = vn(vec2(q.x * 7.8 + sd * 2.1, 4.3));
    float c3 = vn(vec2(q.x * 22.0 + sd * 4.7, 7.9));
    // Undulating organic wooded ridge (broad crowns + ragged conifer tufts + shrubby cliff rim).
    float hBase = maxH * (0.28 + 0.56 * smoothstep(0.16, 0.84, c1) + 0.24 * c2);
    float tuft = maxH * 0.24 * pow(c3, 1.6) * smoothstep(0.25, 0.75, c2);
    float topY = lipY - hBase - tuft;
    // Soft lacy foliage silhouette along the crown top (organic leaf clusters, never smooth curves or triangles).
    float foliage = 0.55 * vn(vec2(q.x * 42.0 + sd, q.y * 46.0))
                  + 0.45 * vn(vec2(q.x * 96.0 + sd * 3.1, q.y * 104.0));
    float d = q.y - topY + 0.022 * (foliage - 0.50);
    return clamp(smoothstep(-2.0 * u, 2.0 * u, d), 0.0, 1.0);
}
// Stepped blocky rock-ledge top edge y(x): produces genuine angular flat-topped granite/basalt shelves
// with abrupt vertical step-downs (zero smooth hills, zero diagonal scratches!).
float wfStepProfile(float x, float baseY, float amp, float freq, float seed) {
    float u = x * freq + seed * 3.7;
    float i = floor(u), f = fract(u);
    float h0 = h3(vec2(i, seed)), h1 = h3(vec2(i + 1.0, seed));
    // Crisp flat rock-block shelf with a steep fractured drop between adjacent blocks!
    float stepEdge = smoothstep(0.74, 0.94, f);
    float blockH = mix(h0, h1, stepEdge);
    // Secondary chipped sub-blocks + tiny natural rock-grain tooth.
    float u2 = x * freq * 2.3 + seed * 9.1;
    float subH = mix(h3(vec2(floor(u2), seed + 5.0)), h3(vec2(floor(u2) + 1.0, seed + 5.0)), smoothstep(0.70, 0.92, fract(u2)));
    float chip = 0.008 * (vn(vec2(x * 36.0 + seed, 2.1)) - 0.5);
    return baseY - amp * (0.72 * blockH + 0.28 * subH) + chip;
}
// Shade a stepped blocky basalt buttress below its jagged top ledge dy = q.y - topY.
// Returns vec3(rockLum, shelfSpec, shadowInk).
vec3 wfButtressShade(vec2 q, float dy, float cx, float depthTone, float seed, float wetBoost) {
    // Crisp geological columnar basalt joints with subtle natural wobble (NO S-curve jigsaw squiggles!).
    float xWarp = 0.042 * (fbv(vec2(q.x * 3.2 + seed, q.y * 2.4)) - 0.5)
                + 0.016 * (vn(vec2(q.x * 14.0, q.y * 18.0 + seed)) - 0.5);
    float xJ = (q.x + xWarp) * (6.4 + 1.4 * sin(seed)) + seed * 4.3;
    float colI = floor(xJ), colF = fract(xJ);
    float colVal = h3(vec2(colI, seed + 2.1));
    float colH2 = h3(vec2(colI, seed + 14.7));
    // Fractured stepped block subdivisions inside each column (irregular heights & angular rock cleavage!).
    float subY = (q.y + 0.014 * (vn(vec2(q.x * 11.0, q.y * 9.0)) - 0.5)) * (4.2 + 2.6 * colVal) + 3.7 * colH2;
    float subI = floor(subY), subF = fract(subY);
    float blkVal = h3(vec2(colI * 3.1 + subI * 7.3, seed + 5.9));
    // Crisp jagged crevice lines (broken naturally so they read as weathered cliff joints, never painted stripes!).
    float crackBreak = smoothstep(0.26, 0.76, vn(vec2(colI * 4.7, q.y * 7.5 + seed)));
    float vCrevice = smoothstep(0.058, 0.0, min(colF, 1.0 - colF)) * (0.25 + 0.75 * crackBreak) * (0.45 + 0.55 * colVal);
    float subShelf = smoothstep(0.14, 0.01, subF) * smoothstep(0.025, 0.085, dy) * (0.35 + 0.65 * blkVal) * 0.42;
    float subCrack = smoothstep(0.91, 1.0, subF) * (0.40 + 0.60 * blkVal) * 0.44;
    // Subtle angled rock facet per block + rich mineral granite/basalt micro-grain.
    float faceStep = q.x < cx ? smoothstep(0.14, 0.60, colF) : smoothstep(0.86, 0.40, colF);
    float stoneGrain = 0.50 * fbv(vec2(q.x * 26.0 + blkVal * 7.0, q.y * 22.0 + seed))
                     + 0.32 * vn(vec2(q.x * 64.0 + seed, q.y * 54.0))
                     + 0.18 * vn(vec2(q.x * 135.0, q.y * 115.0 + seed));
    // Crisp bright horizontal top ledge catching overhead sky light & spray right along dy = 0!
    float topLedge = exp(-max(dy, 0.0) / 0.015) * (0.52 + 0.48 * stoneGrain);
    // Immediate shadowed overhang tuck right under the lip.
    float lipShade = exp(-pow2((dy - 0.026) / 0.018)) * 0.40;
    float gorgeLit = 0.44 + 0.56 * exp(-pow2((q.x - cx) / 0.82));
    float occ = clamp(1.0 - 0.54 * vCrevice - 0.38 * subCrack - lipShade, 0.20, 1.0);
    float wetDark = 1.0 - 0.28 * wetBoost;
    float diffuse = (0.050 + 0.085 * blkVal + 0.085 * faceStep + 0.18 * (stoneGrain - 0.42)) * wetDark * occ * depthTone * gorgeLit;
    float shelfHi = (topLedge * 0.94 + subShelf * 0.48) * (0.52 + 0.65 * wetBoost) * occ * gorgeLit;
    float rLum = clamp(diffuse + 0.32 * shelfHi, 0.020, 0.62);
    float spec = clamp(pow(shelfHi, 1.9) * (0.45 + 0.55 * wetBoost) * 0.62, 0.0, 0.70);
    float sInk = clamp(0.80 * (1.0 - 1.25 * rLum) + 0.16 * vCrevice, 0.14, 0.90);
    return vec3(rLum, spec, sInk);
}
// Continuous turbulent falling water stream mask & luminous whitewater foam threads.
// No hard rectangular cutoffs — smoothly launches from a rocky lip & dissolves into splash mist below!
vec2 wfWaterCurtain(vec2 q, float xCtr, float halfW, float yTop, float yBot, float seed, float speed) {
    float dy = q.y - yTop;
    if (dy < -0.025 || q.y > yBot + 0.045) return vec2(0.0);
    float prog = clamp(dy / max(yBot - yTop, 0.05), 0.0, 1.0);
    // Subtle natural width expansion & ragged wavy outer spray edges as water falls.
    float wob = 0.014 * (fbv(vec2(q.y * 7.5 - 0.20 * t, seed)) - 0.5);
    float wCur = halfW * (0.86 + 0.34 * prog) + wob;
    float dx = abs(q.x - (xCtr + 0.008 * sin(prog * 3.14 + seed))) / max(wCur, 0.008);
    if (dx > 1.35) return vec2(0.0);
    float topLaunch = smoothstep(-0.008, 0.016, dy);
    float botDissolve = smoothstep(yBot + 0.036, yBot - 0.018, q.y);
    float edgeSoft = smoothstep(1.18, 0.52, dx);
    // Accelerating gravitational flow threads (stretch vertically as fall speed grows!).
    float flow = 3.1 * sqrt(max(dy, 0.0) + 0.016) - speed * t + seed * 3.1;
    float fine = 0.56 * vn(vec2(q.x * 92.0 + seed * 4.0, flow * 2.6))
               + 0.44 * vn(vec2(q.x * 42.0 + seed * 9.0, flow * 1.65));
    float ribbons = 0.58 * vn(vec2(q.x * 20.0 + seed * 2.0, flow * 0.95))
                  + 0.42 * vn(vec2(q.x * 10.5 + seed * 7.0, flow * 0.60));
    // Frothy aerated crest right as water pours over the rocky lip + frothy impact apron at bottom.
    float lipCrest = exp(-max(dy, 0.0) * 34.0) * topLaunch;
    float impactFoam = exp(-pow2((q.y - yBot) / 0.030));
    float density = smoothstep(0.16, 0.68, 0.44 * fine + 0.56 * ribbons + 0.32 * lipCrest + 0.22 * impactFoam - 0.24 * dx * dx);
    float alpha = clamp(topLaunch * botDissolve * edgeSoft * density, 0.0, 1.0);
    float bright = clamp(0.46 + 0.54 * fine * ribbons + 0.42 * lipCrest + 0.28 * impactFoam, 0.34, 0.98);
    return vec2(alpha, bright);
}
// Angular faceted wet river stone with small crisp specular water-film glints (fast analytic facets, zero jellybeans!).
vec4 wfStone(vec2 q, vec2 ctr, vec2 rad, float seed, float waterY, float cx, float u) {
    vec2 d = (q - ctr) / max(rad, vec2(0.008));
    if (dot(d, d) > 2.2) return vec4(0.0);
    float ang = atan(d.y, d.x);
    float poly = 0.14 * cos(ang * 3.0 + seed * 4.1) + 0.09 * sin(ang * 5.0 - seed * 2.7)
               + 0.15 * (vn(q * 24.0 + seed * 9.0) - 0.5);
    vec2 df = vec2(d.x, d.y < 0.0 ? d.y * 1.18 : d.y * 0.84);
    float r = length(df) + poly;
    float aa = u / max(min(rad.x, rad.y), 0.01);
    float inS = smoothstep(1.0 + aa, 1.0 - aa, r);
    float above = smoothstep(waterY + 0.006 + u, waterY - 0.004 - u, q.y + 0.003 * sin(q.x * 46.0 + t * 0.9));
    float m = inS * above;
    if (m <= 0.001) return vec4(0.0);
    // Faceted rough wet-slate surface normal (crisp broken rock facets, zero liquid-mercury blobs!).
    float g0 = 0.62 * vn(q * 52.0 + seed * 5.0) + 0.38 * vn(q * 112.0 + seed * 11.0);
    float gx = 0.62 * vn((q + vec2(0.004, 0.0)) * 52.0 + seed * 5.0) + 0.38 * vn((q + vec2(0.004, 0.0)) * 112.0 + seed * 11.0);
    float gy = 0.62 * vn((q + vec2(0.0, 0.004)) * 52.0 + seed * 5.0) + 0.38 * vn((q + vec2(0.0, 0.004)) * 112.0 + seed * 11.0);
    vec3 nrm = normalize(vec3(d.x * 0.70 + (g0 - gx) * 4.4, d.y * 0.85 - 0.36 + (g0 - gy) * 4.4, sqrt(max(1.0 - clamp(dot(d, d) * 0.68, 0.0, 0.90), 0.12))));
    vec3 lDir = normalize(vec3(clamp((cx - ctr.x) * 1.1, -0.60, 0.60), -0.80, 0.52));
    vec3 halfV = normalize(lDir + vec3(0.0, 0.0, 1.0));
    float diff = clamp(dot(nrm, lDir), 0.0, 1.0) * (0.78 + 0.35 * g0);
    // Crisp small pinpoint wet-slate specular glints strictly on sky-facing micro-facets!
    float wetFlecks = smoothstep(0.46, 0.82, vn(q * 88.0 + seed * 13.0));
    float spec = pow(max(dot(nrm, halfV), 0.0), 54.0) * (0.35 + 0.65 * wetFlecks) * smoothstep(0.20, -0.72, d.y) * 0.92;
    float rim = pow(1.0 - max(nrm.z, 0.0), 3.4) * smoothstep(0.05, -0.80, d.y) * 0.18;
    float collar = exp(-abs(q.y - waterY) / 0.0050) * smoothstep(1.04, 0.45, r) * 0.32;
    return vec4(m, diff, clamp(spec + rim, 0.0, 1.0), collar);
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / max(ref.y, 1.0), wd = ref.x / max(ref.y, 1.0);
    vec2 q = rp / max(ref.y, 1.0);
    float lightPage = step(0.5, dot(base, vec3(0.3333)));
    float cx = kp[0] * wd;
    float W = 0.112 * clamp(kp[1], 0.30, 2.50);
    float mistK = clamp(kp[2], 0.0, 1.50);
    float poolY = 0.785;

    // --- 1) AIRY MISTY MOUNTAIN GORGE SKY & SOFT FAR FORESTED RIDGE ---
    float cleftOpen = exp(-pow2((q.x - cx) / 0.56));
    float lum = clamp(0.24 + 0.38 * smoothstep(0.56, 0.0, q.y) * (0.58 + 0.42 * cleftOpen)
              + 0.07 * fbv(vec2(q.x * 1.7 - 0.010 * t, q.y * 4.0)), 0.10, 0.74);
    float sa = 0.24 + 0.26 * cleftOpen;
    float sh = 0.0;
    float sk = 0.12 * (1.0 - cleftOpen);

    // Distant hazy woodland ridge visible through the gorge notch behind the upper falls.
    float farY = 0.215 - 0.060 * fbv(vec2(q.x * 1.4 + 2.8, 3.7)) + 0.036 * exp(-pow2((q.x - cx) / 0.28));
    float farW = wfWoodland(q + vec2(0.24, 0.0), farY, 2.3, 0.105, u);
    lum = mix(lum, 0.24 + 0.10 * cleftOpen, farW * 0.74);
    sk = mix(sk, 0.22, farW * 0.74);

    // --- 2) LAYERED OVERLAPPING STEPPED CLIFF BUTTRESSES (BACK -> FRONT, ZERO FULL-WIDTH STRIPES!) ---
    // Back upper cliff headwall with natural cleft notch where the river spills over.
    float notch = 0.068 * exp(-pow2((q.x - cx) / max(W * 1.75, 0.17)));
    float headTop = wfStepProfile(q.x, 0.215 + notch - 0.055 * smoothstep(0.16, 0.75, abs(q.x - cx)), 0.048, 2.2, 1.4);
    // Natural dense woodland crowning the upper cliff shoulders (tree height tapers naturally into the river cleft — zero vertical cut!).
    float bankTaper = smoothstep(W * 0.65, W * 1.95, abs(q.x - cx));
    float topWoods = wfWoodland(q, headTop + 0.012, 8.7, 0.145 * bankTaper, u) * smoothstep(W * 0.50, W * 0.85, abs(q.x - cx));
    lum = mix(lum, 0.048 + 0.048 * cleftOpen * smoothstep(headTop, headTop - 0.12, q.y), topWoods);
    sa = mix(sa, 0.14, topWoods);
    sk = mix(sk, 0.72, topWoods);

    // Back headwall rock (recessed slightly in cool gorge mist).
    float dyHead = q.y - headTop;
    float inHead = smoothstep(-1.5 * u, 1.5 * u, dyHead);
    if (inHead > 0.001) {
        float wetH = exp(-pow2((q.x - cx) / max(W * 2.4 + 0.18, 0.26)));
        vec3 rh = wfButtressShade(q, dyHead, cx, 0.82, 1.4, wetH);
        lum = mix(lum, rh.x + 0.035 * (1.0 - wetH), inHead);
        sa = mix(sa, 0.20 + 0.22 * rh.y, inHead);
        sh = mix(sh, 0.26 * rh.y, inHead);
        sk = mix(sk, rh.z * 0.88, inHead);
    }

    // Left stepped cliff buttress jutting forward from left edge toward the gorge (steps down in chunky rock terraces!).
    float leftReach = smoothstep(cx - W * 0.55, cx - W * 1.45 - 0.18, q.x);
    float leftTop = wfStepProfile(q.x, 0.345 + 0.175 * smoothstep(cx - 0.85, cx - W * 0.65, q.x), 0.095, 2.7, 5.2);
    float dyLeft = q.y - leftTop;
    float inLeft = smoothstep(-1.5 * u, 1.5 * u, dyLeft) * smoothstep(0.02, 0.18, leftReach + 0.10 * (vn(q * 11.0) - 0.5));
    if (inLeft > 0.001) {
        float wetL = exp(-pow2((q.x - (cx - W * 1.1)) / 0.24));
        vec3 rl = wfButtressShade(q, dyLeft, cx, 0.96, 5.2, wetL);
        lum = mix(lum, rl.x, inLeft);
        sa = mix(sa, 0.18 + 0.26 * rl.y, inLeft);
        sh = mix(sh, 0.34 * rl.y, inLeft);
        sk = mix(sk, rl.z, inLeft);
    }

    // Right stepped cliff buttress jutting forward from right edge (higher bolder framing crag!).
    float rightReach = smoothstep(cx + W * 0.62, cx + W * 1.45 + 0.16, q.x);
    float rightTop = wfStepProfile(q.x, 0.305 + 0.165 * smoothstep(cx + 0.78, cx + W * 0.72, q.x), 0.090, 2.9, 9.6);
    float dyRight = q.y - rightTop;
    float inRight = smoothstep(-1.5 * u, 1.5 * u, dyRight) * smoothstep(0.02, 0.18, rightReach + 0.10 * (vn(q * 12.0 + 3.0) - 0.5));
    if (inRight > 0.001) {
        float wetR = exp(-pow2((q.x - (cx + W * 1.1)) / 0.24));
        vec3 rr = wfButtressShade(q, dyRight, cx, 1.00, 9.6, wetR);
        lum = mix(lum, rr.x, inRight);
        sa = mix(sa, 0.18 + 0.26 * rr.y, inRight);
        sh = mix(sh, 0.34 * rr.y, inRight);
        sk = mix(sk, rr.z, inRight);
    }

    // --- 3) UPPER FALL CURTAINS + OFFSET PROJECTING MID-GORGE ROCK LEDGES THAT BREAK THE FLOW! ---
    // Stream A (Left main heavy plunge): pours continuously from headTop down onto Lower Ledge B (y ~ 0.61)!
    float yLedgeA = wfStepProfile(q.x, 0.455, 0.026, 4.2, 13.7);
    float yLedgeB = wfStepProfile(q.x, 0.625, 0.028, 3.8, 18.4);

    vec2 wUpperLeft = wfWaterCurtain(q, cx - 0.24 * W, W * 0.56, headTop - 0.004, yLedgeB + 0.025, 1.7, 0.58);
    vec2 wUpperRight = wfWaterCurtain(q, cx + 0.36 * W, W * 0.44, headTop - 0.004, yLedgeA + 0.016, 4.3, 0.54);
    // Thin silvery side rill spilling over the stepped left buttress ledges.
    vec2 wSideRill = wfWaterCurtain(q, cx - W * 1.82, W * 0.14, leftTop - 0.003, poolY + 0.01, 11.2, 0.48);

    float wTopA = clamp(max(max(wUpperLeft.x, wUpperRight.x), wSideRill.x * 0.72), 0.0, 1.0);
    float wTopB = max(max(wUpperLeft.y * wUpperLeft.x, wUpperRight.y * wUpperRight.x), wSideRill.y * wSideRill.x * 0.72) / max(wTopA, 0.001);
    if (wTopA > 0.001) {
        lum = mix(lum, wTopB, wTopA);
        sa = mix(sa, 0.24, wTopA);
        sh = mix(sh, 0.68 * wTopA * smoothstep(0.45, 0.96, wTopB), wTopA);
        sk *= 1.0 - wTopA;
    }

    // Projecting Rock Ledge A (jutting in from right-center at y ~ 0.455 — physically catches wUpperRight!).
    float maskLedgeA = smoothstep(W * 0.95, W * 0.18, abs(q.x - (cx + 0.52 * W)))
                     * smoothstep(-1.5 * u, 1.5 * u, q.y - yLedgeA)
                     * smoothstep(yLedgeA + 0.14, yLedgeA + 0.055, q.y);
    if (maskLedgeA > 0.001) {
        vec3 ra = wfButtressShade(q, q.y - yLedgeA, cx, 1.04, 13.7, 0.95);
        lum = mix(lum, ra.x, maskLedgeA);
        sh = mix(sh, 0.44 * ra.y, maskLedgeA);
        sk = mix(sk, ra.z, maskLedgeA);
    }

    // Mid-tier broken cascades bouncing off Rock Ledge A down into the pool / lower apron!
    vec2 wMidR1 = wfWaterCurtain(q, cx + 0.34 * W, W * 0.44, yLedgeA - 0.005, poolY + 0.02, 7.1, 0.62);
    vec2 wMidR2 = wfWaterCurtain(q, cx + 0.98 * W, W * 0.28, yLedgeA + 0.006, poolY + 0.02, 14.5, 0.55);
    float wMidA = clamp(max(wMidR1.x, wMidR2.x * 0.88), 0.0, 1.0);
    float wMidB = max(wMidR1.y * wMidR1.x, wMidR2.y * wMidR2.x * 0.88) / max(wMidA, 0.001);
    if (wMidA > 0.001) {
        lum = mix(lum, wMidB, wMidA);
        sa = mix(sa, 0.24, wMidA);
        sh = mix(sh, 0.72 * wMidA * smoothstep(0.42, 0.96, wMidB), wMidA);
        sk *= 1.0 - wMidA;
    }

    // Projecting Rock Ledge B (jutting in from left-center at y ~ 0.625 — breaks wUpperLeft into frothy apron!).
    float maskLedgeB = smoothstep(W * 1.15, W * 0.24, abs(q.x - (cx - 0.48 * W)))
                     * smoothstep(-1.5 * u, 1.5 * u, q.y - yLedgeB)
                     * smoothstep(yLedgeB + 0.14, yLedgeB + 0.06, q.y);
    if (maskLedgeB > 0.001) {
        vec3 rb = wfButtressShade(q, q.y - yLedgeB, cx, 1.06, 18.4, 1.0);
        lum = mix(lum, rb.x, maskLedgeB);
        sh = mix(sh, 0.46 * rb.y, maskLedgeB);
        sk = mix(sk, rb.z, maskLedgeB);
    }

    // Lower foaming whitewater apron spilling off Ledge B into the misty plunge pool!
    vec2 wLowL = wfWaterCurtain(q, cx - 0.26 * W, W * 0.78, yLedgeB - 0.006, poolY + 0.025, 19.3, 0.66);
    if (wLowL.x > 0.001) {
        lum = mix(lum, wLowL.y, wLowL.x);
        sa = mix(sa, 0.22, wLowL.x);
        sh = mix(sh, 0.76 * wLowL.x * smoothstep(0.40, 0.96, wLowL.y), wLowL.x);
        sk *= 1.0 - wLowL.x;
    }

    // Billowy localized splash mist plumes erupting where water impacts Ledge A & Ledge B!
    float mistA = exp(-pow2((q.x - (cx + 0.40 * W)) / max(W * 0.95, 0.09)) - pow2((q.y - (yLedgeA - 0.006)) / 0.042))
                * (0.42 + 0.58 * fbv(vec2(q.x * 7.2 - 0.04 * t, q.y * 8.0 + 0.16 * t))) * mistK * 0.62;
    float mistB = exp(-pow2((q.x - (cx - 0.24 * W)) / max(W * 1.15, 0.11)) - pow2((q.y - (yLedgeB - 0.006)) / 0.048))
                * (0.42 + 0.58 * fbv(vec2(q.x * 6.4 + 0.04 * t, q.y * 7.4 + 0.18 * t))) * mistK * 0.68;
    float midMist = clamp(mistA + mistB, 0.0, 0.84);
    lum = mix(lum, 0.82, midMist);
    sa = mix(sa, 0.20, midMist);
    sh = mix(sh, 0.44 * midMist, midMist);
    sk *= 1.0 - midMist;

    // --- 4) CALM DARK PLUNGE POOL WITH EXPANDING FALLS RIPPLES & BROKEN SHIMMER ---
    float wy = q.y - poolY;
    float inPool = smoothstep(-u, 2.2 * u, wy + 0.005 * sin(q.x * 12.0));
    if (inPool > 0.001) {
        float pz = 0.092 / (max(wy, 0.0) + 0.044);
        float rx = (q.x - cx) * (1.0 + 0.22 * pz);
        float rDist = length(vec2((q.x - (cx + 0.10 * W)) * 0.48, max(wy, 0.0) * 2.4));
        float rings = 0.5 + 0.5 * sin(rDist * 40.0 - 1.05 * t) * exp(-rDist * 3.0);
        float wv = 0.58 * vn(vec2(rx * 5.4, pz * 8.0 + 0.38 * t)) + 0.42 * vn(vec2(rx * 14.5 + 2.8, pz * 16.0 + 0.65 * t));
        float nearF = exp(-pow2((q.x - (cx + 0.08 * W)) / max(W * 2.5 + 0.56 * max(wy, 0.0), 0.18)));
        float churn = exp(-max(wy, 0.0) * 26.0) * nearF * smoothstep(0.24, 0.72, wv + 0.32 * rings);
        float refl = nearF * smoothstep(0.32, 0.78, wv * 0.72 + 0.34 * rings) * exp(-3.8 * max(wy, 0.0));
        float pLum = clamp(0.032 + 0.082 * wv * (0.35 + 0.65 * nearF) + 0.44 * refl + 0.52 * churn, 0.020, 0.94);
        lum = mix(lum, pLum, inPool);
        sa = mix(sa, 0.38 + 0.28 * refl, inPool);
        sh = mix(sh, 0.48 * churn + 0.26 * refl, inPool);
        sk = mix(sk, clamp(0.76 * (1.0 - min(1.0, 1.45 * nearF + churn)), 0.0, 0.86), inPool);
    }

    // --- 5) ASYMMETRIC ANGULAR WET RIVER STONES WITH CRISP SMALL SPECULAR GLINTS ---
    for (int i = 0; i < 6; i++) {
        vec2 bc; vec2 br; float bW; float bSd;
        if (i == 0) { bc = vec2(cx - W * 1.90 - 0.24, poolY + 0.105); br = vec2(0.118, 0.056); bW = poolY + 0.128; bSd = 1.3; }
        else if (i == 1) { bc = vec2(cx - W * 1.42 - 0.06, poolY + 0.062); br = vec2(0.068, 0.034); bW = poolY + 0.078; bSd = 4.7; }
        else if (i == 2) { bc = vec2(cx - W * 2.35 - 0.40, poolY + 0.168); br = vec2(0.145, 0.068); bW = poolY + 0.205; bSd = 8.1; }
        else if (i == 3) { bc = vec2(cx + W * 1.72 + 0.12, poolY + 0.082); br = vec2(0.095, 0.046); bW = poolY + 0.102; bSd = 15.2; }
        else if (i == 4) { bc = vec2(cx + W * 1.24 + 0.04, poolY + 0.040); br = vec2(0.050, 0.024); bW = poolY + 0.052; bSd = 19.8; }
        else { bc = vec2(cx + W * 2.10 + 0.26, poolY + 0.155); br = vec2(0.130, 0.062); bW = poolY + 0.190; bSd = 23.5; }
        vec4 st = wfStone(q, bc, br, bSd, bW, cx, u);
        if (st.x <= 0.001) continue;
        float distAtt = exp(-0.80 * abs(bc.x - cx));
        float sLum = clamp(0.024 + 0.098 * st.y * (0.45 + 0.55 * distAtt) + 0.84 * st.z * (0.55 + 0.45 * distAtt), 0.018, 0.96);
        lum = mix(lum, max(sLum, st.w), st.x);
        sa = mix(sa, 0.22 + 0.24 * st.z, st.x);
        sh = mix(sh, clamp(0.84 * st.z, 0.0, 0.90), st.x);
        sk = mix(sk, clamp(0.84 * (1.0 - min(1.0, 1.8 * st.z + st.w)), 0.0, 0.90), st.x);
    }

    // --- 6) BILLOWY RISING PLUNGE MIST DISSOLVING THE BASE OF THE WATERFALL (kp[2]) ---
    vec2 mp = vec2((q.x - (cx + 0.06 * W)) / max(0.16 + 2.4 * W, 0.28), (q.y - (poolY - 0.014)) / 0.155);
    float mN = 0.58 * fbv(vec2(q.x * 4.2 - 0.024 * t, q.y * 5.0 + 0.14 * t))
             + 0.42 * vn(vec2(q.x * 9.2 + 0.030 * t, q.y * 10.2 + 0.20 * t));
    float mistBase = mistK * exp(-mp.x * mp.x - mp.y * mp.y * (mp.y > 0.0 ? 4.8 : 0.85))
                   * smoothstep(0.10, 0.86, 0.28 + 0.96 * mN);
    float mf = clamp(mistBase, 0.0, 0.92);
    lum = mix(lum, 0.84, mf);
    sa = mix(sa, 0.18, mf);
    sh = mix(sh, 0.50 * mf, mf);
    sk *= 1.0 - mf;

    // --- 7) DARK VS LIGHT POLARITY: AIRY WHITE PAPER SKY & WHITEWATER ON LIGHT MODE, RICH STEPPED INK ROCKS! ---
    float darkG = clamp(lum, 0.015, 0.98);
    // Keep sky, waterfall foam, and mist pure airy paper white; stepped dark crags & boulders read as layered charcoal wash!
    float lightG = clamp(smoothstep(0.74, 0.032, lum) * 0.86, 0.008, 0.88);
    g = mix(darkG, lightG, lightPage);
    a = clamp(mix(sa, 0.16 + 0.34 * lightG, lightPage) * mix(1.35, 0.6, peak), 0.0, 1.0);
    hot = clamp(mix(sh, smoothstep(0.55, 0.88, lightG) * 0.66, lightPage), 0.0, 0.88);
    ink = clamp(mix(sk, 0.24 * smoothstep(0.62, 0.88, lightG), lightPage), 0.0, 0.90);
    c2 = clamp(mf * 0.36 + midMist * 0.28, 0.0, 0.55);
    wh = 0.92;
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
    float u = 1.0 / ref.y, wd = ref.x / ref.y;
    vec2 q = rp / ref.y;
    float N = clamp(floor(kp[0] + 0.5), 1.0, 14.0);
    // Keep drops well-separated and graceful on narrow portrait screens too.
    float narrow = smoothstep(0.45, 1.10, wd);
    float rFit = mix(0.62, 1.0, narrow);

    // Viscous metaball field: blobs rise and sink in slow convection columns along
    // the left and right thirds so the middle stays calmer behind note text.
    float sum = 0.0, heatW = 0.0, sSum = 0.0;
    vec2 gr = vec2(0.0);
    for (int i = 0; i < 14; i++) {
        float fi = float(i); if (fi >= N) break;
        float h1 = h3(vec2(fi, 3.1)), h2 = h3(vec2(fi, 8.7)), h3v = h3(vec2(fi, 14.3));
        float sideS = mod(fi, 2.0) < 0.5 ? 0.0 : 1.0;
        float lane = (mod(fi, 3.0) < 1.5) ? mix(0.11 + 0.23 * h1, 0.66 + 0.23 * h1, sideS) : (0.30 + 0.40 * h1);
        float w = 0.019 + 0.016 * h2;
        float ph = 6.28318 * (fi / N + 0.14 * h3v) + w * t;
        float s = sin(ph), ds = cos(ph);
        // Slow convection cycle staying inside the visible vessel (0.14 .. 0.94).
        float y = 0.55 - 0.39 * (s + 0.16 * sin(2.0 * ph));
        float cx = wd * lane + 0.032 * rFit * sin(0.07 * t + 14.0 * h1 + 1.8 * s);
        float r = kp[1] * rFit * (0.042 + 0.052 * (0.35 + 0.65 * h3v)) * (1.0 + 0.05 * sin(0.18 * t + 9.0 * h1));
        // Buoyant squash-and-stretch: elongated while moving, slightly oblate at turnarounds.
        float stretch = 0.87 + 0.20 * (1.0 - ds * ds);
        vec2 sc = vec2(1.0 / sqrt(stretch), stretch);
        vec2 d = (q - vec2(cx, y)) * sc;
        float r2 = r * r;
        float dd = dot(d, d) + 0.14 * r2;
        float e = 1.14 * r2 / dd;
        sum += e;
        gr -= (2.0 * e / dd) * (d * sc);
        heatW += e * smoothstep(0.06, 0.98, y);
        sSum += e * r;
    }

    // Molten wax pool resting over the base heater, gently feeding rising necks.
    float swayB = 0.015 * sin(q.x * 2.6 + 0.08 * t) + 0.008 * cos(q.x * 5.2 - 0.06 * t);
    float domeB = 0.012 * narrow * cos((q.x / max(wd, 0.2) - 0.5) * 6.28318);
    float yPool = 0.928 - domeB + swayB;
    float fb = exp((q.y - yPool) * 15.0);
    float yTop = 0.018 + 0.011 * sin(q.x * 3.0 - 0.05 * t);
    float ft = 0.34 * exp((yTop - q.y) * 18.0);
    sum += fb + ft;
    gr.y += 15.0 * fb - 18.0 * ft;
    float avgHeat = (heatW + fb * 1.0 + ft * 0.05) / max(sum, 0.01);
    float avgR = (sSum + fb * 0.095 + ft * 0.075) / max(sum, 0.01);

    // Crisp 1-pixel anti-aliased edge of the liquid wax.
    float gLen = length(gr);
    float aa = max(gLen * u * 1.15, 0.005);
    float wax = smoothstep(1.0 - aa, 1.0 + aa, sum);

    // Background fluid: quiet dark glass vessel warmed softly from the base bulb below.
    float bulb = exp(-2.25 * (1.0 - q.y)) * (0.76 + 0.24 * exp(-pow2((q.x / max(wd, 0.2) - 0.5) / 0.72)));
    float nearGlow = exp(-max(1.0 - sum, 0.0) * 6.2) * (0.22 + 0.78 * smoothstep(0.18, 1.0, q.y));
    float fluidG = 0.018 + 0.135 * bulb * kp[2] + 0.075 * nearGlow * kp[2];
    float fluidA = 0.40 * bulb + 0.50 * nearGlow;
    float fluidInk = 0.28 * (1.0 - min(1.0, bulb * 1.2 + nearGlow * 0.7));

    // A few tiny suspended wax micro-beads drifting lazily upward in the warm current.
    float beads = 0.0;
    vec2 bp = vec2(q.x + 0.014 * sin(0.14 * t + q.y * 3.0), q.y + 0.014 * t) * 7.8;
    vec2 bid = floor(bp), bf = fract(bp);
    float hb = h3(bid + 23.7);
    if (hb < 0.07) {
        vec2 bo = 0.26 + 0.48 * vec2(h3(bid + 4.1), h3(bid + 9.2));
        float rb = 0.030 + 0.022 * h3(bid + 12.5);
        vec2 bd = bf - bo;
        float m = smoothstep(rb + 7.8 * u, rb - 7.8 * u, length(bd));
        float bLit = 0.55 + 0.45 * clamp(bd.y / max(rb, 0.01), -1.0, 1.0);
        beads = m * bLit * (0.35 + 0.65 * smoothstep(0.08, 0.95, q.y));
    }

    // Smooth singularity-free 3D sphere normal from the inverse potential (1 - 1/sum).
    // For a sphere S = R^2 / r^2, 1/S = r^2 / R^2 is a smooth paraboloid with zero pinch at r = 0.
    float invS = 1.0 / max(sum, 1.0);
    float hDome = sqrt(max(1.0 - invS, 0.0));              // 0 at silhouette rim, ~0.92 at thick core
    vec2 gradInv = (-gr * invS * invS) * (avgR * 0.55);    // smooth outward slope, 0 at center
    vec3 N3 = normalize(vec3(gradInv, max(hDome, 0.06)));

    // Local thermal glow: hottest near the bottom bulb and inside thin stretched necks.
    float yHeat = smoothstep(0.02, 0.98, q.y);
    float heat = clamp(0.52 * yHeat + 0.48 * avgHeat, 0.0, 1.0);
    // Thin-neck glow: inside wax where thickness is modest and field slope flattens (saddle point).
    float neck = smoothstep(0.78, 0.24, hDome) * smoothstep(0.55, 0.08, length(gradInv)) * smoothstep(1.02, 1.15, sum);

    // Directional illumination from the lamp bulb directly below (+y is down):
    // lower bellies glow warmly from underneath, shading smoothly to cool velvety crowns above.
    float underLit = clamp(dot(N3, normalize(vec3(0.0, 0.85, 0.52))) * 0.62 + 0.38, 0.0, 1.0);
    // Deep subsurface light scattering upward through the translucent molten wax.
    float rimThin = pow(1.0 - hDome, 1.55);
    float coreScatter = (0.32 + 0.44 * underLit) * (0.42 + 0.58 * heat) * (0.68 + 0.32 * smoothstep(0.0, 0.85, hDome));
    float sss = (rimThin * (0.38 + 0.62 * underLit) + 0.62 * neck) * (0.44 + 0.56 * heat) * kp[2];
    // Heated base glow shining right up through the bottom molten pool.
    float baseHeat = exp(-5.8 * max(1.0 - q.y, 0.0)) * (0.45 + 0.55 * kp[2]);
    // Gentle cooled-wax shadow on thick upper hemispheres far from the bulb.
    float coolTop = smoothstep(0.12, -0.82, N3.y) * smoothstep(0.12, 0.78, hDome) * (1.0 - 0.58 * heat);
    // Broad silky wax sheen on lower curves catching the lamp bulb (matte-translucent, no plastic dot).
    float sheenBot = pow(max(dot(N3, normalize(vec3(0.05, 0.76, 0.65))), 0.0), 6.0) * (0.30 + 0.70 * heat);
    float sheenTop = pow(max(dot(N3, normalize(vec3(-0.35, -0.45, 0.82))), 0.0), 5.0) * 0.09;
    float marble = 0.96 + 0.08 * vn(q * 5.2 + vec2(0.0, 0.025 * t));

    float waxG = clamp((coreScatter + 0.32 * sss + 0.22 * sheenBot + 0.24 * baseHeat + sheenTop - 0.14 * coolTop) * marble, 0.12, 0.96);
    float waxInk = clamp(0.24 * coolTop, 0.0, 0.30);
    float waxHot = clamp((0.32 * sss * heat + 0.34 * neck * kp[2] + 0.24 * sheenBot * heat + 0.28 * baseHeat) * (0.55 + 0.45 * kp[2]), 0.0, 0.80);

    g = mix(fluidG + 0.34 * beads * (1.0 - wax), waxG, wax);
    a = mix(max(fluidA, 0.72 * beads), clamp(0.76 + 0.24 * sss, 0.0, 1.0), wax);
    c2 = wax * clamp(smoothstep(0.84, 0.18, heat) * 0.85 * (1.0 - 0.4 * sss), 0.0, 0.88);
    hot = mix(0.15 * beads * (1.0 - wax), waxHot, wax);
    ink = mix(fluidInk * (1.0 - 0.7 * beads), waxInk, wax);
    wh = 0.84;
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
