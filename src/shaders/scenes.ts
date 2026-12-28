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
