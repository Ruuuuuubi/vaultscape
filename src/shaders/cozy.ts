/* Warm places at night. */


/* Candlelight: a tranquil wax candle breathing softly with warm concentric glow. */
export const CANDLE_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q = obj(rp, kp[0], kp[1], 0.0) / max(kp[2], 0.08);
    float u = 1.0 / (max(kp[2], 0.08) * unit());
    float T = t;
    float sway = kp[5] * 0.065 * (sin(T * 1.9) + 0.45 * sin(T * 4.3 + 1.2));
    float breath = 1.0 + 0.04 * sin(T * 1.4) + 0.025 * sin(T * 3.7);
    float fh = kp[3] * 0.52 * breath;

    // Warm concentric halo filling the dark room.
    vec2 fc = vec2(sway * 0.5, 0.34 * fh);
    float rd = length(q - fc);
    float halo = kp[4] * (0.58 * exp(-rd * 1.35) + 0.28 * exp(-rd * 0.45));
    float haze = 0.92 + 0.16 * fbv(q * 0.9 + vec2(0.0, -0.05 * T));
    g = 0.02 + halo * haze;
    a = clamp(0.85 * halo, 0.0, 1.0);
    ink = 0.55 * (1.0 - clamp(halo * 1.4, 0.0, 1.0));
    hot = 0.18 * exp(-rd * 3.2) * kp[4];

    // Wax pillar below the wick (y < 0).
    float cw = 0.21;
    float rimY = -0.02 - 0.028 * cos(clamp(q.x / cw, -1.0, 1.0) * 3.14159);
    float inWax = smoothstep(u, -u, abs(q.x) - cw) * smoothstep(rimY + u, rimY - u, q.y);
    if (inWax > 0.0) {
        float nx = clamp(q.x / cw, -1.0, 1.0);
        float cyl = sqrt(max(1.0 - nx * nx, 0.0));
        float sub = exp(-(rimY - q.y) * 2.8) * kp[6];
        float drip = smoothstep(0.72, 0.92, vn(vec2(q.x * 16.0, q.y * 4.0))) * exp(-(rimY - q.y) * 4.0);
        float waxLum = (0.06 + 0.16 * cyl) + sub * (0.35 + 0.45 * cyl + 0.12 * drip);
        g = mix(g, waxLum, inWax);
        a = mix(a, clamp(0.25 + 0.75 * sub, 0.0, 1.0), inWax);
        hot = mix(hot, 0.22 * sub * sub * cyl, inWax);
        ink = mix(ink, 0.65 * (1.0 - sub) * (1.0 - 0.5 * cyl), inWax);
    }
    // Thin dark wick.
    float wickX = q.x - 0.12 * sway * clamp(q.y / 0.10, 0.0, 1.0);
    float wick = smoothstep(0.011 + u, 0.006, abs(wickX)) * step(-0.04, q.y) * step(q.y, 0.11);
    g = mix(g, 0.08, wick); a *= 1.0 - wick; hot *= 1.0 - wick; ink = mix(ink, 0.85, wick);

    // Teardrop flame with luminous core and inner dark blue-cool base.
    float fy = (q.y - 0.05) / max(fh, 0.05);
    if (fy > -0.15 && fy < 1.25) {
        float bend = sway * fy * fy;
        float fx = q.x - bend;
        float fw = 0.145 * pow(max(1.0 - fy, 0.0), 0.72) * smoothstep(-0.08, 0.22, fy);
        float d = abs(fx) / max(fw, 0.002);
        float fl = smoothstep(1.0 + 3.0 * u / max(fw, 0.02), 0.78, d) * smoothstep(-0.02, 0.08, fy) * smoothstep(1.04, 0.88, fy);
        float inner = smoothstep(0.65, 0.15, d) * smoothstep(0.18, 0.42, fy) * smoothstep(0.95, 0.52, fy);
        float coolBase = smoothstep(0.55, 0.1, d) * smoothstep(0.0, 0.14, fy) * smoothstep(0.32, 0.14, fy);
        float fGlow = exp(-length(vec2(fx * 2.5, (fy - 0.42) * 1.4)) * 2.2) * 0.55;
        g += fGlow;
        g = mix(g, clamp(0.75 + 0.35 * inner - 0.45 * coolBase, 0.0, 1.0), fl);
        a = mix(a, clamp(0.95 - 0.35 * inner, 0.0, 1.0), fl);
        hot = max(hot, fl * (0.45 + 0.55 * inner) * (1.0 - 0.8 * coolBase));
        ink *= 1.0 - fl;
    }
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

/* Cathedral light: Gothic rose window tracery casting slanted dusty sunbeams. */
export const CATHEDRAL_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q = obj(rp, kp[0], kp[1], 0.0);
    float R = max(kp[2], 0.08), u = 1.0 / unit(), T = t;
    float ang = radians(kp[6]);
    vec2 dir = vec2(sin(ang), -cos(ang)), perp = vec2(cos(ang), sin(ang));

    // Volumetric sunbeams streaming from the rose window along dir.
    float al = dot(q, dir), ac = dot(q, perp);
    float spread = R * (0.95 + 0.55 * max(al, 0.0));
    float inCone = smoothstep(-0.15 * R, 0.25 * R, al) * exp(-pow2(ac / max(spread, 0.05)) * 1.6);
    float rayTex = 0.45 + 0.55 * pow2(0.5 + 0.5 * sin(ac / max(spread, 0.05) * 14.0 + 1.8 * fbv(vec2(ac * 3.5, al * 0.8 + 0.10 * T))));
    float rays = kp[4] * inCone * rayTex * exp(-max(al, 0.0) * 0.95) * (0.75 + 0.35 * fbv(q * 2.2 - dir * 0.12 * T));
    g = 0.02 + 0.58 * rays;
    a = clamp(0.88 * rays, 0.0, 1.0);
    hot = 0.28 * rays * rays;
    ink = 0.62 * (1.0 - clamp(rays * 1.6, 0.0, 1.0));

    // Rose window tracery geometry.
    vec2 w = q / R;
    float r = length(w), th = atan(w.y, w.x), uw = u / R;
    float N = floor(kp[3] + 0.5);
    if (r < 1.12) {
        float inWin = smoothstep(1.0 + uw, 1.0 - uw, r);
        float sec = abs(mod(th + 3.14159 / N, 6.28318 / N) - 3.14159 / N);
        float spoke = smoothstep(0.024 + uw, 0.012, r * sin(sec));
        float ring1 = smoothstep(0.032 + uw, 0.018, abs(r - 0.98));
        float ring2 = smoothstep(0.025 + uw, 0.012, abs(r - 0.62));
        float ring3 = smoothstep(0.024 + uw, 0.012, abs(r - 0.26));
        // Pointed trefoil / petal arches in outer ring.
        vec2 pc = vec2(r * cos(sec) - 0.78, r * sin(sec));
        float tref = smoothstep(0.022 + uw, 0.010, abs(length(pc) - 0.17));
        vec2 ic = vec2(r * cos(sec) - 0.44, r * sin(sec));
        float innerArch = smoothstep(0.020 + uw, 0.010, abs(length(ic) - 0.14));
        float stone = max(max(ring1, max(ring2, ring3)), max(spoke * step(0.16, r), max(tref, innerArch)));
        float glass = inWin * (1.0 - stone);
        float paneCol = 0.35 + 0.65 * h3(vec2(floor((th + 3.14159) / (6.28318 / N)), floor(r * 3.0)));
        float glow = (0.55 + 0.45 * (1.0 - r * 0.5)) * (0.85 + 0.15 * sin(0.2 * T + r * 4.0));
        g = mix(g, glow * (0.45 + 0.55 * paneCol), glass);
        a = mix(a, clamp(0.55 + 0.5 * paneCol, 0.0, 1.0), glass);
        hot = mix(hot, 0.52 * (1.0 - r * 0.6) * paneCol, glass);
        ink = mix(ink, 0.85, stone * inWin);
        g = mix(g, 0.06, stone * inWin);
        a *= 1.0 - 0.85 * stone * inWin;
        hot *= 1.0 - stone * inWin;
    }

    // Floating dust motes illuminated inside the sunbeams.
    if (kp[5] > 0.01) {
        vec2 ms = q * 6.5 + vec2(0.02 * T, -0.045 * T), mc = floor(ms), mf = fract(ms);
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
            vec2 k = vec2(float(i), float(j)), id = mod(mc + k, 251.0);
            float h = h3(id + 3.7);
            if (h > kp[5] * 0.42) continue;
            vec2 o = 0.2 + 0.6 * vec2(h3(id + 1.1), h3(id + 8.3)) + 0.08 * vec2(sin(T * 0.5 + 20.0 * h), cos(T * 0.4 + 15.0 * h));
            float d = length(mf - k - o);
            float mote = exp(-d * d * 180.0) * (0.35 + 1.4 * inCone) * (0.6 + 0.4 * sin(T * 1.8 + 40.0 * h));
            g += 0.85 * mote; a = max(a, mote); hot = max(hot, 0.7 * mote);
        }
    }
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

