/* Fjord: mountain ridges one behind the other, mist, a low sun and water
 * that mirrors them. */
export const FJORD_FIELD = `
float ridge(float x, float seed, int oct) {
    float h = 0.0, am = 0.60, f = 1.0;
    for (int i = 0; i < 6; i++) {
        if (i >= oct) break;
        float n = 1.0 - abs(2.0 * noise(vec2(x * f + seed * 7.3, seed * 3.1 + float(i))) - 1.0);
        h += am * n * (0.45 + 0.55 * n);
        am *= 0.42; f *= 2.05;
    }
    return h;
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float y = rp.y / ref.y, x = rp.x / ref.y, wd = ref.x / ref.y, WL = kp[3];
    float wet = step(WL, y), dw = max(y - WL, 0.0), yy = y, xx = x;
    if (wet > 0.5) {
        float zz = 1.0 / (dw + 0.02);
        float r1 = noise(vec2(x * 5.0 + 0.08 * t, zz * 1.6 + 0.35 * t)) - 0.5, r2 = noise(vec2(x * 17.0, zz * 4.2 + 0.7 * t)) - 0.5;
        yy = WL - dw * 0.95 + (r1 * 0.13 + r2 * 0.07) * (0.10 + 1.5 * dw) * kp[6];
        xx = x + 0.02 * r2 * dw * kp[6];
    }
    vec2 sun = vec2(kp[4] * wd, WL * 0.52);
    float sd = length(vec2(xx, yy) - sun), SR = 0.045, disc = 1.0 - smoothstep(SR, SR + 2.0 / ref.y, sd);
    float halo = exp(-sd * 4.2), up = clamp(yy / WL, 0.0, 1.0);
    float cl = fbm(vec2(xx * 1.3 + 0.012 * t, yy * 8.0)), str = smoothstep(0.46, 0.75, cl) * smoothstep(0.05, 0.45, up);
    g = 0.06 + 0.40 * up * up * up + 0.42 * halo + 0.16 * str;
    float ac = 0.85 * halo + 0.25 * up * up * up + 0.15 * str * halo, sunny = disc;
    g = mix(g, 1.0, disc); ac = max(ac, disc);
    float dark = 0.25 * (1.0 - up), L = kp[0];
    for (int i = 0; i < 7; i++) {
        if (float(i) >= L) break;
        float f = L > 1.5 ? float(i) / (L - 1.0) : 1.0, id = float(i) + 1.0, fr = mix(1.5, 0.95, f);
        // The front rows are high at the sides, so the valley stays open.
        float V = clamp(abs(xx - (0.50 + 0.10 * sin(id * 2.1)) * wd) / (0.5 * wd), 0.0, 1.0);
        float env = kp[1] * mix(0.42, 0.80, f) * mix(0.80, 0.10 + 1.05 * V * V, smoothstep(0.0, 0.7, f));
        float r = ridge(xx * fr, id, 6), top = WL - env * r, e = 0.02;
        if (f > 0.99) {
            vec2 tr = vec2(xx * 62.0, xx * 97.0 + 0.4), ti = floor(tr), tf = 1.0 - abs(2.0 * fract(tr) - 1.0);
            top -= 0.034 * max(tf.x * hash(vec2(ti.x, 2.0)), tf.y * 0.8 * hash(vec2(ti.y, 5.0))) * smoothstep(0.0, 0.05, WL - top);
        }
        float in_ = smoothstep(top - 0.8 / ref.y, top + 0.8 / ref.y, yy);
        if (in_ <= 0.0) continue;
        float sl = (ridge((xx + e) * fr, id, 3) - ridge((xx - e) * fr, id, 3)) / (2.0 * e) * env;
        float toSun = clamp((sun.x - xx) * 2.5, -1.0, 1.0), down = yy - top;
        float face = clamp(0.42 - 0.65 * sl * toSun, 0.0, 1.0);       // the slope that looks at the sun
        float rock = fbm(vec2(xx * 9.0 + down * 7.0 * clamp(sl * 1.5, -1.0, 1.0), yy * 15.0 + id * 5.0));
        float gul = fbm(vec2(xx * 26.0 + down * 16.0 * clamp(sl * 1.5, -1.0, 1.0), yy * 9.0 + id * 3.0));
        float snow = smoothstep(0.42, 0.60, 0.5 * rock + 0.5 * gul + 0.16 * (1.0 - smoothstep(0.0, 0.45 * env + 0.02, down))) * (1.0 - smoothstep(0.10 * env, mix(0.60, 0.42, f) * env + 0.02, down + 0.25 * env * (rock - 0.5)));
        float near1 = 1.0 - smoothstep(0.55, 0.95, f);
        snow *= 0.25 + 0.75 * near1;
        float mist = kp[2] * exp(-(WL - yy) / mix(0.15, 0.05, f)) * (0.35 + 1.1 * fbm(vec2(xx * 2.0 + 0.02 * t * (1.0 + f), yy * 6.0 + id)));
        float haze = (1.0 - f) * (0.45 + 0.55 * kp[2]);               // far rows fade into the sky
        float lum = 0.03 + 0.08 * face * rock + (0.10 + 0.46 * face) * snow * near1;
        lum = mix(lum, 0.30 + 0.28 * halo + 0.10 * snow, haze * 0.85) + 0.42 * mist * mix(1.0, 0.30, f);
        g = mix(g, lum, in_);
        ac = mix(ac, (0.75 * halo + 0.10) * mix(0.25 + 0.75 * snow * face, 1.0, haze) + 0.30 * mist * halo, in_);
        sunny *= 1.0 - in_;
        dark = mix(dark, 0.85 * (1.0 - haze) * (1.0 - clamp(1.5 * mist + 1.3 * snow, 0.0, 1.0)), in_);
    }
    if (wet > 0.5) { g = g * (0.80 - 0.5 * dw) + 0.06 * exp(-dw * 60.0); ac *= 0.9;
        float gl = smoothstep(0.50, 0.78, noise(vec2(x * 16.0, 9.0 / (dw + 0.05) + 0.5 * t))) * exp(-abs(x - sun.x) / (0.035 + 0.22 * dw)) * exp(-dw * 2.0) * min(kp[6] + 0.3, 1.0);
        g += 0.55 * gl; ac += 0.9 * gl;
        dark = max(dark * 0.9, 0.35 * smoothstep(0.0, 0.3, dw)); sunny *= 0.45; }
    a = smoothstep(0.55 * peak - 0.30, 0.55 * peak + 0.45, ac);
    hot = 0.70 * sunny + 0.18 * halo * halo * (1.0 - sunny) * step(yy, WL);
    ink = dark;
}
`;

/* Pine forest: rows of trees in the fog, darker towards the viewer. */
export const FOREST_FIELD = `
// How far inside a tree the point is, in heights of the page. H: the mean height of a tree.
float pine(float x, float yb, float H, float sd) {
    float W = 0.25 * H, best = -1.0, c0 = floor(x / W);
    for (int i = -1; i <= 1; i++) {
        float c = c0 + float(i), h1 = hash(vec2(c, sd)), h2 = hash(vec2(c + 5.5, sd + 2.0));
        float h = H * (0.42 + 0.80 * h1 * h1 + 0.15 * h2), cx = (c + 0.5 + 0.85 * (h2 - 0.5)) * W;
        cx += 0.012 * H * kp[5] * sin(0.55 * t + 0.9 * c + sd) * yb / H;                       // the wind
        float d = h - yb;                                                    // from the top of the tree
        if (d < 0.0 || yb < -0.6 * H) { best = max(best, -max(-d, abs(x - cx))); continue; }
        float k = d / h, side_ = x > cx ? 1.0 : -1.0, n = 17.0 + 8.0 * h2;
        // Branches: each one hangs down and ends in a tip.
        float v = pow(k, 0.80) * n + 0.35 * side_ * h1 + 0.25 * noise(vec2(d / H * 30.0, c + side_ * 3.0)), b = fract(v), id = floor(v);
        float reach = (0.19 + 0.08 * h1) * h * pow(k, 1.05) * (0.50 + 0.65 * hash(vec2(id + 3.0 * side_, c + sd)));
        float w = reach * (0.42 + 0.58 * pow(b, 1.5) * smoothstep(1.0, 0.90, b)) * smoothstep(1.02, 0.90, k) + 0.010 * h;
        w += 0.022 * h * sqrt(k) * (noise(vec2(d / H * 85.0, abs(x - cx) / H * 60.0 + c * 3.0 + side_)) + noise(vec2(d / H * 190.0, abs(x - cx) / H * 90.0 + side_)) - 1.0);
        w = min(w, 0.22 * d + 0.0015 * h);                                    // a pointed top
        best = max(best, w - abs(x - cx));
    }
    return best;
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float y = rp.y / ref.y, x = rp.x / ref.y, wd = ref.x / ref.y, u = 1.0 / ref.y, L = kp[0];
    vec2 mo = vec2(x - kp[4] * wd, y - 0.24);
    float md = length(mo), mt, halo = exp(-md * 3.0) * kp[3], disc = moonDisc(mo, 0.058, u, mt) * step(0.01, kp[3]);
    float cl = fbm(vec2(x * 1.2 + 0.008 * t, y * 4.0));
    g = 0.17 + 0.20 * smoothstep(0.0, 0.7, y) + 0.45 * halo + 0.12 * (cl - 0.4) + 0.60 * disc * mt;
    float col = 0.75 * halo + 0.15 * smoothstep(0.0, 0.7, y) + 0.3 * disc, dk = 0.35 * (1.0 - smoothstep(0.0, 0.5, y)) * (1.0 - halo), hh = 0.75 * disc * mt;
    for (int i = 0; i < 7; i++) {
        if (float(i) >= L) break;
        float f = L > 1.5 ? float(i) / (L - 1.0) : 1.0, id = float(i) * 3.7 + 1.0;
        float H = kp[1] * mix(0.085, 0.50, pow(f, 1.7)), xs = x + 5.0 * id;
        float hill = kp[6] * (0.26 * (1.0 - 0.6 * f) * (noise(vec2(xs * mix(1.5, 0.75, f), id)) - 0.5) + 0.06 * (noise(vec2(xs * 4.0, id)) - 0.5));
        float yb = mix(0.47, 1.06, pow(f, 0.9)) - hill - y;                   // height above the ground of this row
        // The fog lies in the valley behind this row.
        float fog = kp[2] * smoothstep(0.35 * H + 0.20, -0.02, yb - 0.3 * H) * (0.25 + 1.0 * fbm(vec2(x * 1.7 + 0.018 * t * (1.0 + f), y * 5.0 + id)));
        float fl = 0.30 + 0.35 * halo;
        g = mix(g, fl, clamp(fog, 0.0, 0.85) * step(0.5, float(i)) * 0.8); dk *= 1.0 - clamp(fog, 0.0, 0.85) * 0.8; col = mix(col, 0.75 * halo + 0.25, clamp(fog, 0.0, 0.85) * 0.6);
        float in_ = yb < 1.6 * H ? smoothstep(-0.7 * u, 0.7 * u, pine(xs, yb, H, id)) : 0.0;
        in_ = max(in_, smoothstep(0.02 * H, -0.02 * H, yb));
        if (in_ <= 0.0) continue;
        hh *= 1.0 - in_;
        float air = pow(1.0 - f, 0.95) * (0.42 + 0.50 * kp[2]);
        float low = kp[2] * mix(0.75, 0.25, f) * smoothstep(1.0 * H, -0.05 * H, yb) * (0.3 + 0.9 * fbm(vec2(x * 2.6 + 0.02 * t, y * 6.0 + id * 2.0)));
        float lum = mix(0.05, 0.31 + 0.30 * halo, clamp(air, 0.0, 0.92)) + 0.24 * low;
        g = mix(g, lum, in_);
        dk = mix(dk, 0.92 * (1.0 - clamp(1.25 * air + 0.9 * low, 0.0, 1.0)), in_);
        col = mix(col, 0.60 * halo + 0.32 * air + 0.2 * low, in_);
    }
    a = smoothstep(peak - 0.60, peak + 0.40, col);
    hot = hh + 0.10 * halo * halo;
    ink = dk;
}
`;

/* Harbour at night: a town along the shore, a lighthouse with a turning
 * beam, and the lights on the water. */
export const HARBOUR_FIELD = `
float bx(float d, float u) { return smoothstep(u, -u, d); }          // 1 inside, with a soft edge
float box_(vec2 p, vec2 c, vec2 h, float u) { vec2 d = abs(p - c) - h; return bx(max(d.x, d.y), u); }
// The lighthouse and the house of the keeper. p: the tower is 1 high.
// Gives light, cover, dark and accent.
vec4 house(vec2 p, float u) {
    float L = 0.0, M = 0.0, K = 0.0, W = 0.0, m, c;
    // Rock.
    float top = 0.085 * exp(-pow(p.x / 0.42, 4.0)) + 0.035 * exp(-p.x * p.x * 9.0) * noise(vec2(p.x * 16.0, 2.0)) + 0.02 * noise(vec2(p.x * 40.0, 5.0)) - 0.012;
    m = bx(p.y - top, u); c = fbm(p * vec2(17.0, 26.0));
    L = mix(L, 0.03 + 0.13 * smoothstep(0.45, 0.75, c) * smoothstep(top - 0.10, top, p.y), m); K = mix(K, 0.80 - 0.5 * smoothstep(0.5, 0.8, c), m); M = max(M, m);
    // House: wall, windows, roof, chimney.
    m = box_(p, vec2(0.275, 0.128), vec2(0.115, 0.064), u); L = mix(L, 0.62 - 0.10 * step(0.5, fract(p.y * 62.0)), m); K = mix(K, 0.0, m); M = max(M, m);
    float rf = max(abs(p.x - 0.275) * 0.55 + (p.y - 0.262), 0.187 - p.y);
    m = max(bx(rf, u) * bx(abs(p.x - 0.275) - 0.132, u), box_(p, vec2(0.335, 0.250), vec2(0.011, 0.028), u)); L = mix(L, 0.16, m); K = mix(K, 0.35, m); M = max(M, m);
    for (int i = 0; i < 3; i++) {
        float f = float(i);
        m = box_(p, vec2(0.205 + 0.07 * f, 0.140), vec2(0.0135, 0.018), u); float cr = max(bx(abs(p.x - 0.205 - 0.07 * f) - 0.0014, u), bx(abs(p.y - 0.142) - 0.0014, u));
        L = mix(L, (i == 1 ? 0.10 : 0.85) * (1.0 - 0.6 * cr), m); W = mix(W, i == 1 ? 0.0 : 1.0, m);
    }
    // Tower: wide foot, slim top, bands, light from the left.
    float ty = clamp((p.y - 0.06) / 0.68, 0.0, 1.0), hw = 0.056 + 0.036 * pow(1.0 - ty, 1.6);
    m = bx(abs(p.x) - hw, u) * bx(0.06 - p.y, u) * bx(p.y - 0.735, u);
    float nx = clamp(p.x / hw, -1.0, 1.0), sh = clamp(0.62 - 0.62 * nx, 0.0, 1.0) * (0.55 + 0.45 * sqrt(1.0 - nx * nx)) + 0.06 * smoothstep(0.75, 1.0, nx);
    float bands = smoothstep(-u, u, sin((p.y - 0.02) * 6.28318 / 0.27) * 0.043), stone = 0.94 + 0.12 * noise(vec2(p.x * 60.0, floor(p.y * 48.0) * 3.0));
    L = mix(L, mix(0.13, 0.92, bands) * (0.10 + 0.90 * sh) * stone, m); K = mix(K, (1.0 - bands) * 0.30 + 0.45 * (1.0 - sh), m); W = mix(W, (1.0 - bands) * 0.75, m); M = max(M, m);
    for (int i = 0; i < 3; i++) {
        vec2 wc = vec2(-0.004, 0.27 + 0.165 * float(i));
        m = box_(p, wc, vec2(0.013, 0.021), u); L = mix(L, 0.05, m); K = mix(K, 0.7, m);
        m = box_(p, wc, vec2(0.008, 0.016), u); L = mix(L, i == 2 ? 0.12 : 0.88, m); W = mix(W, i == 2 ? 0.0 : 1.0, m);
    }
    m = max(box_(p, vec2(0.0, 0.098), vec2(0.018, 0.030), u), bx(length(p - vec2(0.0, 0.128)) - 0.018, u)); L = mix(L, 0.05, m); K = mix(K, 0.75, m);
    // Gallery on brackets, with a railing.
    m = bx(abs(p.x) - mix(0.056, 0.092, clamp((p.y - 0.700) / 0.035, 0.0, 1.0)), u) * bx(0.700 - p.y, u) * bx(p.y - 0.735, u);
    L = mix(L, 0.55 * (0.15 + 0.85 * sh), m); K = mix(K, 0.25, m); W = mix(W, 0.0, m); M = max(M, m);
    m = box_(p, vec2(0.0, 0.742), vec2(0.099, 0.0075), u); L = mix(L, 0.75 * (0.35 + 0.65 * clamp(0.5 - p.x * 5.0, 0.0, 1.0)), m); K = mix(K, 0.1, m); W = mix(W, 0.0, m); M = max(M, m);
    float post = bx(abs(mod(p.x + 0.0093, 0.0186) - 0.0093) - 0.0016, u) * bx(abs(p.x) - 0.096, u), rail = bx(min(abs(p.y - 0.798), abs(p.y - 0.775)) - 0.0022, u);
    m = max(post, rail * bx(abs(p.x) - 0.096, u)) * bx(0.749 - p.y, u) * bx(p.y - 0.800, u);
    // Lantern room: glass between thin bars, then the railing in front.
    float ls = box_(p, vec2(0.0, 0.758), vec2(0.053, 0.014), u); L = mix(L, 0.16 + 0.30 * sh, ls); K = mix(K, 0.2, ls); W = mix(W, 0.0, ls); M = max(M, ls);
    float gl = box_(p, vec2(0.0, 0.832), vec2(0.049, 0.062), u);
    float bar = max(bx(abs(mod(p.x + 0.0082, 0.0164) - 0.0082) - 0.0013, u), bx(abs(p.y - 0.850) - 0.0014, u));
    float lampG = exp(-pow2(length((p - vec2(0.0, 0.835)) * vec2(1.0, 0.8)) / 0.030));
    L = mix(L, mix(0.34 + 0.75 * lampG, 0.10, bar * 0.8), gl); W = mix(W, 1.0, gl); K = mix(K, 0.0, gl); M = max(M, gl);
    L = mix(L, 0.70, m * 0.85); K = mix(K, 0.0, m * 0.85); W = mix(W, 0.0, m * 0.85); M = max(M, m * 0.85);
    // Dome with a ball on top.
    float dy = clamp((p.y - 0.894) / 0.062, 0.0, 1.0), dw = 0.059 * sqrt(1.0 - dy * dy);
    m = max(bx(abs(p.x) - dw, u) * bx(0.894 - p.y, u) * bx(p.y - 0.956, u), box_(p, vec2(0.0, 0.895), vec2(0.064, 0.0045), u));
    L = mix(L, 0.22 + 0.55 * clamp(0.45 - p.x * 9.0, 0.0, 1.0), m); W = mix(W, 0.75, m); K = mix(K, 0.10, m); M = max(M, m);
    m = max(bx(length(p - vec2(0.0, 0.966)) - 0.0095, u), box_(p, vec2(0.0, 0.985), vec2(0.0018, 0.022), u)); L = mix(L, 0.40, m); W = mix(W, 0.0, m); K = mix(K, 0.0, m); M = max(M, m);
    return vec4(L, M, K, W);
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float y = rp.y / ref.y, x = rp.x / ref.y, wd = ref.x / ref.y, WL = kp[1], u = 1.0 / ref.y;
    float wet = step(WL, y), dw = max(y - WL, 0.0), rip = 0.0;
    if (wet > 0.5) {
        float zz = 1.0 / (dw + 0.03);
        rip = (noise(vec2(x * 7.0, zz * 2.2 + 0.5 * t)) - 0.5) + 0.7 * (noise(vec2(x * 19.0 + 3.0, zz * 5.0 - 0.8 * t)) - 0.5);
    }
    float yy = wet > 0.5 ? WL - dw * 0.92 : y, xx = x + rip * (0.012 + 0.16 * dw) * kp[4];
    float hill = 0.0, far = 0.30 * kp[6] * fbm(vec2(xx * 1.1 + 3.0, 1.0)), near_ = 0.17 * kp[6] * fbm(vec2(xx * 2.3 + 9.0, 4.0)) + 0.005 * kp[6] * noise(vec2(xx * 70.0, 3.0));
    near_ *= 0.55 + 0.45 * sin(xx * 1.7 + 0.5);
    float inF = smoothstep(-u, u, yy - (WL - far)), inN = smoothstep(-u, u, yy - (WL - near_));
    float sky_ = 0.05 + 0.34 * exp(-(WL - yy) * 4.0);
    g = mix(mix(sky_, 0.15, inF), 0.025, inN);
    if (wet > 0.5) g *= 0.75;
    g += 0.16 * exp(-abs(y - WL) / 0.006) + 0.08 * exp(-abs(y - WL) / 0.03);
    ink = mix(0.12 * smoothstep(WL, 0.0, yy), 0.85, inN);
    if (wet < 0.5) g += (1.0 - max(inF, inN)) * sky(vec2(x, -y) + 4.0, u, kp[5]);
    a = 0.0;
    // The town. Each cell has one lamp, somewhere on the near hill.
    float glow = 0.0, warm = 0.0, core = 0.0;
    for (int i = 0; i < 3; i++) {
        float n = 26.0 + 17.0 * float(i), c0 = floor(xx * n);
        for (int j = -1; j <= 1; j++) {
            float c = c0 + float(j), h = hash(vec2(c, 3.0 + 7.0 * float(i)));
            float clus = smoothstep(0.35, 0.65, noise(vec2(c / n * 2.6 + 2.0, 5.0)));
            if (h > kp[0] * (0.25 + 0.75 * clus)) continue;
            float lx = (c + 0.2 + 0.6 * hash(vec2(c, 11.0))) / n, h2 = hash(vec2(c, 17.0 + float(i)));
            float ly = 0.006 + 0.75 * h2 * h2 * 0.17 * kp[6] * fbm(vec2(lx * 2.3 + 9.0, 4.0)) * (0.55 + 0.45 * sin(lx * 1.7 + 0.5));
            float b = (0.35 + 0.65 * hash(vec2(c, 23.0))) * (0.92 + 0.08 * sin(t * 1.7 + 40.0 * h)), L;
            if (wet < 0.5) {
                float d = length(vec2(xx - lx, y - (WL - ly)));
                L = b * (exp(-d * d / (0.0026 * 0.0026)) + 0.30 * exp(-d / 0.010));
                core += b * exp(-d * d / (0.0022 * 0.0022));
            } else {
                float w = 0.0030 + 0.020 * dw, dx = xx - lx;
                L = b * exp(-dx * dx / (w * w)) * exp(-dw * (4.0 + 9.0 * h2)) * (0.55 + 1.3 * smoothstep(-0.25, 0.45, rip)) * 0.8;
            }
            glow += L; warm += L * step(h2, 0.72);
        }
    }
    g += glow; a = max(a, clamp(warm * 1.4, 0.0, 1.0));
    // The lighthouse on a skerry.
    float lx = kp[2] * wd, hx = x - lx, ph = 0.45 * t, s1 = sin(ph), c1 = cos(ph);
    vec2 lamp = vec2(lx, WL - 0.150);
    float qx = xx - lx, up = WL - yy, show = step(0.001, kp[3]), SZ = 0.19 * kp[7];
    lamp.y = WL - 0.835 * SZ;
    if (show > 0.5 && up > -0.002 && up < SZ * 1.05 && abs(qx) < SZ * 0.9) {
        vec4 H = house(vec2(qx, up) / SZ, u / SZ);
        g = mix(g, H.x, H.y); a = mix(a, H.w, H.y); ink = mix(ink, H.z, H.y); core = max(core * (1.0 - H.y), H.y * H.w * step(0.7, H.x));
    }
    float flash = pow(max(c1, 0.0), 40.0) + pow(max(-c1, 0.0), 40.0), beam = 0.0;
    if (wet < 0.5) {
        for (int k = 0; k < 2; k++) {
            float sg = (k == 0 ? 1.0 : -1.0) * s1, dx = hx * sign(sg), len = abs(sg) * 1.1 + 0.03;
            if (dx > 0.0) {
                float hw = 0.0035 + 0.075 * dx, dy = (y - lamp.y) / hw;
                beam += exp(-dy * dy * 1.6) * exp(-dx / len * 1.5) * (0.35 + 0.65 * abs(c1) + 0.1) * (0.8 + 0.3 * fbm(vec2(x * 3.0 - 0.05 * t, y * 6.0)));
            }
        }
        float ld = length(vec2(hx, y - lamp.y));
        beam += (0.7 + 2.2 * flash) * exp(-ld / 0.011) + 0.45 * flash * exp(-ld / 0.09);
    } else {
        beam = (0.35 + 1.6 * flash) * exp(-pow2((xx - lx) / (0.004 + 0.05 * dw))) * exp(-dw * 5.0) * (0.4 + 1.4 * smoothstep(-0.2, 0.4, rip));
    }
    beam *= kp[3];
    g += 0.62 * beam; a = max(a, clamp(beam * 1.2, 0.0, 1.0));
    a *= smoothstep(1.15, 0.35, peak * (1.0 - 0.6 * clamp(g, 0.0, 1.0)));
    hot = clamp(0.8 * core + 0.9 * smoothstep(0.7, 1.8, beam) + 0.35 * smoothstep(0.5, 1.2, glow), 0.0, 1.0);
    ink *= 1.0 - clamp(g * 2.0 - 0.1, 0.0, 1.0);
}
`;

/* Aurora: four curtains of light, one behind the other. Each has a sharp
 * lower edge and tall vertical rays that fade upwards, up to near the top
 * of the pane. The curtains add as light (a screen blend), so
 * each one stays visible where they overlap. Still stars twinkle. */
export const AURORA_FIELD = `
void field(vec2 rp, vec2 p, float px, out float g, out float a) {
    float y = rp.y / ref.y;                  // 0 at the top
    float dark = 1.0, edge = 0.0;
    for (int k = 0; k < 4; k++) {
        float fk = float(k);
        float xs = p.x * (0.7 + 0.3 * fk) + 0.4 * fbm(vec2(p.x * 0.5 + 3.1 * fk, 0.02 * t + fk)) + 0.012 * t * (fk - 1.5);
        float y0 = 0.86 - 0.15 * fk + 0.06 * sin(xs * (2.6 - 0.3 * fk) + 0.04 * t + 2.0 * fk) + 0.10 * (fbm(vec2(xs * 2.0 + 7.0 * fk, 0.015 * t)) - 0.5);
        float hgt = (0.22 + 0.38 * noise(vec2(xs * 3.0, 0.03 * t + 5.0 * fk))) * (1.0 - 0.15 * fk) * kp[0];
        float rays = 0.25 + 0.75 * pow(noise(vec2(xs * (34.0 - 5.0 * fk), 0.12 * t + 9.0 * fk)), 1.5);
        rays = 1.0 - kp[1] * (1.0 - rays);
        float up = y0 - y;
        float c = up > 0.0 ? exp(-up / hgt) * (0.35 + 0.65 * rays) : exp(up / (0.010 + 0.02 * fk));
        float fold = 0.45 + 0.55 * noise(vec2(xs * 1.4 - 0.02 * t, fk * 4.0));
        float lit = clamp(c * fold * (1.0 - 0.18 * fk), 0.0, 1.0);
        dark *= 1.0 - lit;
        edge = max(edge, up > 0.0 ? exp(-up / 0.07) * fold * (1.0 - 0.2 * fk) : 0.0);
    }
    float I = 1.0 - dark;
    float star = 0.0;
    for (int i = 0; i < 2; i++) {
        float n = i == 0 ? 40.0 : 19.0;
        vec2 sq = rp / ref.y * n, c = floor(sq);
        float h = hash(c + float(i) * 17.3 + 3.7), b = pow(hash(c + 5.5), 2.0);
        if (h > 0.30) continue;
        vec2 o = 0.15 + 0.7 * vec2(hash(c + 11.1), hash(c + 29.3));
        star += (1.0 - smoothstep(0.6, 1.5 + 1.7 * b, length(fract(sq) - o) * ref.y / n / max(ref.y / 1000.0, 1.0))) * (0.45 + 0.75 * b) * (0.80 + 0.20 * sin(t * 2.0 + 60.0 * h));
    }
    g = 0.85 * I + kp[2] * star * (1.0 - I);
    a = smoothstep(peak - 0.2, peak + 0.2, max(0.7 * I, edge));   // the accent goes up the rays
}
`;

/* Thunderstorm: clouds that light up from the inside, and a bolt now and
 * then. Each flash rises fast and fades slowly, so nothing flickers. */
export const STORM_FIELD = `
float flash(float k, out vec2 at, out float id) {
    float P = max(kp[1], 0.5) * (1.0 + 0.37 * k), T = t / P + 0.41 * k + 0.13;
    id = floor(T) + 57.0 * k;
    float age = fract(T) * P;
    at = vec2(hash(vec2(id, 1.7)), hash(vec2(id, 5.3)));
    float e = smoothstep(0.0, 0.10, age) * exp(-1.5 * age) + 0.55 * smoothstep(0.55, 0.72, age) * exp(-1.9 * max(age - 0.72, 0.0));
    return kp[1] > 0.0 ? e : 0.0;
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float H = kp[5], y = rp.y / ref.y, x = (rp.x - 0.5 * ref.x) / ref.y, wd = ref.x / ref.y, up = H - y, u = 1.0 / ref.y;
    vec2 at1, at2; float id1, id2;
    float e1 = flash(0.0, at1, id1), e2 = flash(1.0, at2, id2);
    vec2 c1 = vec2((at1.x - 0.5) * wd * 0.9, 0.16 + 0.55 * at1.y * H), c2_ = vec2((at2.x - 0.5) * wd * 0.9, 0.12 + 0.6 * at2.y * H);
    float land = 0.0, Y = up;
    if (up < 0.0) { land = 1.0; Y = -up * 0.8; }
    float w = kp[4] * t;
    // The clouds: seen from below, so they get smaller towards the horizon.
    float z = 1.0 / (Y + 0.20);
    vec2 cq = vec2(x * z * 0.62 + 0.010 * w, z * 1.15 - 0.016 * w);
    vec2 wp = vec2(fbm(cq * 1.1 + 3.0), fbm(cq * 1.1 + 9.0 + 0.006 * w)) - 0.5;
    float d = fbm(cq * 1.5 + 1.5 * wp), d2 = fbm(cq * 1.5 + 1.5 * wp + vec2(0.0, 0.22)), fine = fbm(cq * 5.5 + 3.5 * wp);
    float body = smoothstep(0.62 - 0.45 * kp[0], 0.80 - 0.30 * kp[0], d);
    float rel = clamp(0.42 + 3.2 * (d - d2) + 1.2 * (fine - 0.5), 0.0, 1.0);
    float far_ = exp(-Y * 9.0);
    g = 0.04 + body * (0.03 + 0.50 * rel * rel * (0.35 + 1.1 * fine)) + 0.20 * (1.0 - body) * (0.5 + fine) + 0.30 * far_;
    ink = 0.65 * body * (1.0 - rel) * (1.0 - far_);
    float col = 0.45 * far_ + 0.25 * (1.0 - body) + 0.22 * rel * body;
    // The light inside the clouds: strongest where the cloud is thick.
    float l1 = e1 * exp(-dot(vec2(x, Y) - c1, (vec2(x, Y) - c1) * vec2(3.2, 9.0))), l2 = e2 * exp(-dot(vec2(x, Y) - c2_, (vec2(x, Y) - c2_) * vec2(4.5, 13.0)));
    float L = (l1 + 0.75 * l2) * (0.30 + 1.15 * body * (0.25 + 0.55 * fine + 0.55 * rel));
    g += 0.95 * L; col += 0.95 * L; ink *= 1.0 - min(1.6 * (l1 + l2), 1.0);
    hot = 0.60 * smoothstep(0.45, 1.1, L);
    // Curtains of rain below the clouds.
    float sh = smoothstep(0.42, 0.75, noise(vec2(x * 2.2 + 0.35 * Y + 0.012 * w, 3.0))) * smoothstep(0.42, 0.05, Y);
    float rn = kp[3] * sh * (0.55 + 0.45 * noise(vec2(x * 60.0 + 14.0 * Y, Y * 2.5 + 1.1 * t)));
    g = mix(g, 0.13 + 0.30 * (l1 + l2), 0.75 * rn); ink = mix(ink, 0.25, 0.6 * rn);
    // The bolt.
    float bolt = 0.0, glow = 0.0;
    if (hash(vec2(id1, 8.8)) < kp[2] && e1 > 0.003) {
        float top = c1.y;
        for (int k = 0; k < 4; k++) {
            float fk = float(k), y0 = k == 0 ? top : top * (0.86 - 0.20 * fk), y1 = k == 0 ? 0.0 : y0 * (0.25 + 0.15 * fk);
            float s = (y0 - Y) * 1.0, sd = id1 * 3.1;
            // The path of the main bolt; a branch leaves it at y0.
            float n0 = (noise(vec2(Y * 6.0, sd)) - 0.5) * 0.20 + (noise(vec2(Y * 21.0, sd + 4.0)) - 0.5) * 0.065 + (noise(vec2(Y * 70.0, sd + 8.0)) - 0.5) * 0.020;
            float bx = c1.x + n0;
            if (k > 0) bx += (hash(vec2(sd, fk)) > 0.5 ? 1.0 : -1.0) * s * (0.55 + 0.4 * hash(vec2(sd, fk + 3.0))) + (noise(vec2(Y * 30.0, sd + 20.0 * fk)) - 0.5) * 0.10 * smoothstep(0.0, 0.08, s);
            float dx = abs(x - bx), in_ = smoothstep(0.0, k == 0 ? 0.10 : 0.004, s) * smoothstep(y1 - 0.01, y1 + 0.03, Y);
            float th = (k == 0 ? 1.0 : 0.55 * smoothstep(y1, y0, Y));
            bolt += in_ * th * exp(-dx * dx / pow2(1.3 * u * (k == 0 ? 1.4 : 1.0) + 0.0008));
            glow += in_ * th * (0.010 / (dx + 0.018)) * exp(-dx * 9.0);
        }
        float ee = smoothstep(0.02, 0.5, e1);
        bolt *= ee * (1.0 - land); glow *= ee * (1.0 - 0.6 * land);
    }
    if (land > 0.5) {
        // Water under the storm: a dim, stretched copy of the light.
        float rip = noise(vec2(x * 9.0 / (Y + 0.15), 2.2 / (Y + 0.03) + 0.3 * t));
        g = 0.05 + 0.55 * g * (0.55 + 0.7 * rip) * exp(-Y * 1.5) + 0.10 * far_;
        col *= 0.8; hot *= 0.35 * rip; ink = mix(0.35, 0.65, smoothstep(0.0, 0.3, Y)); glow *= rip;
    }
    g += bolt + 0.55 * glow;
    hot = clamp(hot + bolt + 0.35 * glow, 0.0, 1.0); ink *= 1.0 - clamp(bolt + glow, 0.0, 1.0);
    a = clamp(smoothstep(peak - 0.60, peak + 0.35, col) + 0.8 * glow, 0.0, 1.0);
}
`;

/* Sea: real perspective, waves with sharp crests from many directions, and
 * a sky that reflects in them. Waves smaller than a pixel fade out, or the
 * far water would flicker. */
export const SEA_FIELD = `
float cloud(vec2 d) { return smoothstep(0.42, 0.80, fbm(vec2(d.x * 1.5 + 0.010 * t, d.y * 7.0 + 2.0))) * smoothstep(0.0, 0.10, d.y); }
float MX;
float skyL(vec2 d) {                                   // d: sideways and up, in heights of the page
    vec2 m = d - vec2(MX, 0.17);
    float glow = exp(-length(m * vec2(1.0, 1.25)) * 4.2) * kp[3];
    return 0.10 + 0.30 * exp(-max(d.y, 0.0) * 5.5) + 0.62 * glow + kp[4] * cloud(d) * (0.10 + 0.55 * glow);
}
// The big waves only: their height above the mean water.
float big(vec2 p, float foot) {
    float f = 0.75 / kp[1], am = 1.0, h = 0.0;
    for (int i = 0; i < 5; i++) {
        float fi = float(i), an = 1.35 + (0.35 + 0.045 * fi) * sin(fi * 2.4 + 0.6) + 0.02 * fi;
        vec2 d = vec2(cos(an), sin(an));
        float ph = dot(p, d) * f + 0.80 * min(sqrt(f), 2.6) * t + 5.1 * fi, e = exp(sin(ph) - 1.0);
        h += am * smoothstep(1.5, 0.25, foot * f) * (e - 0.466);
        p -= d * e * cos(ph) * am * 0.30 / f;
        f *= 1.26; am *= 0.80;
    }
    return h;
}
vec2 slope(vec2 p, float foot, out float h) {
    vec2 s = vec2(0.0);
    float f = 0.75 / kp[1], am = 1.0;
    h = 0.0;
    for (int i = 0; i < 24; i++) {
        float fi = float(i), an = 1.35 + (0.35 + 0.045 * fi) * sin(fi * 2.4 + 0.6) + 0.02 * fi;
        vec2 d = vec2(cos(an), sin(an));
        float ph = dot(p, d) * f + 0.80 * min(sqrt(f), 2.6) * t + 5.1 * fi, e = exp(sin(ph) - 1.0), dx = e * cos(ph);
        float w = am * smoothstep(0.5, 0.08, foot * f);
        s += d * f * w * dx; h += w * e;
        p -= d * dx * am * 0.30 / f;
        f *= 1.26; am *= 0.80;
    }
    return s;
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float y = rp.y / ref.y, x = (rp.x - 0.5 * ref.x) / ref.y, HZ = kp[5], yy = y - HZ, u = 1.0 / ref.y;
    MX = (kp[2] - 0.5) * ref.x / ref.y;
    vec2 up = vec2(x, max(-yy, 0.0)), mo = up - vec2(MX, 0.17);
    float mt, gl = exp(-length(mo) * 4.2) * kp[3], disc = moonDisc(mo, 0.040, u, mt) * step(0.01, kp[3]);
    float S = skyL(up);
    g = S; a = 0.0; hot = 0.0; ink = 0.35 * smoothstep(0.05, 0.6, up.y) * (1.0 - gl);
    float col = 0.85 * gl + 0.35 * exp(-up.y * 7.0);
    if (yy < 0.0) {
        g = mix(g, 0.95 * mt, disc); hot = 0.90 * disc * mt; col = max(col, disc);
    } else {
        float D0 = 0.62 / (yy + 0.002), foot = D0 * D0 * u / 0.62 * 0.45, h, A = 0.135 * kp[0], D = D0, hb = 0.0;
        // Follow the line of sight to the first wave that it meets, so a wave hides the water behind it.
        float s0 = max(0.62 - 1.5 * A, 0.05) / (yy + 0.002), ds = (0.62 + 1.1 * A) / (yy + 0.002) / 11.0 - s0 / 11.0, gap = 1.0, gp = 1.0, ft = max(foot, 0.35 * ds);
        for (int i = 0; i < 12; i++) {
            float s = s0 + ds * float(i);
            hb = big(vec2(x * s, s), ft);
            gap = 0.62 - yy * s - A * hb;
            D = s;
            if (gap < 0.0) break;
            gp = gap;
        }
        if (gap < 0.0 && D > s0) D -= ds * gap / (gap - gp);
        hb = big(vec2(x * D, D), ft);
        // Water that is seen at a flat angle: one pixel covers more of it.
        float e2 = 0.02 * D + 0.02, k = A * (big(vec2(x * (D + e2), D + e2), ft) - hb) / e2, look = max(yy + k, 0.0) / (yy + 0.002);
        foot = D * D0 * u / 0.62 * 0.45 / clamp(look, 0.22, 1.6);
        vec2 sl = slope(vec2(x * D, D), foot, h) * 0.135 * kp[0];
        vec3 n = normalize(vec3(-sl.x, 1.0, -sl.y)), v = normalize(vec3(x, -yy - 0.02, 1.0)), r = reflect(v, n);
        r.y = abs(r.y); r.z = max(r.z, 0.05);
        float F = 0.03 + 0.97 * pow(1.0 - clamp(dot(-v, n), 0.0, 1.0), 4.0);
        vec2 rd = vec2(r.x, r.y) / r.z;
        float refl = skyL(vec2(clamp(rd.x, -3.0, 3.0), min(rd.y, 2.0)));
        vec3 m = normalize(vec3(MX, 0.17, 1.0));
        float md = max(dot(normalize(r), m), 0.0), sp = pow(md, 300.0) * 1.2 + pow(md, 60.0) * 0.42;
        sp *= kp[3];
        float body = 0.03 + 0.055 * h * smoothstep(0.0, 0.5, yy);
        g = F * refl * 1.25 + body + sp;
        float foam = 0.0, shade = 1.0;
        if (kp[6] > 0.0) {
            // White water: only some crests break. The foam starts at the top of the
            // wave, falls down the front in strips.
            vec2 pw = vec2(x * D, D) / kp[1] * 1.5;
            float near_ = smoothstep(0.30, 0.02, foot), gate = smoothstep(0.40, 0.66, noise(pw * vec2(0.42, 0.30) + vec2(3.0, 0.10 * t)));
            float strip = mix(0.5, 0.55 * noise(pw * vec2(7.0, 1.7)) + 0.45 * noise(pw * vec2(19.0, 4.5) + 7.0), near_);
            float fine = mix(0.5, 0.5 * noise(pw * vec2(46.0, 24.0)) + 0.5 * noise(pw * vec2(105.0, 60.0)), smoothstep(0.03, 0.003, foot));
            float c = hb - 0.80 + 0.62 * gate * min(kp[6], 1.4) + 1.1 * (strip - 0.5);
            float brk = smoothstep(0.0, 0.42, c) * (0.50 + 0.75 * fine) * smoothstep(0.12, 0.55, gate + 0.4 * (kp[6] - 1.0));
            shade = 0.45 + 0.35 * strip + 0.55 * fine * strip + 0.20 * smoothstep(0.2, 1.0, c);
            foam = clamp(kp[6] * brk, 0.0, 1.0) * smoothstep(0.012, 0.055, yy) * smoothstep(1.3, 2.8, D / kp[1]);
        }
        g = mix(g, 0.85 * shade + 0.25 * sp, 0.92 * foam);
        float haze = exp(-yy * 30.0);
        g = mix(g, S, haze * 0.85);
        col = 0.40 * F + 0.9 * sp + 0.35 * refl * F + 0.25 * haze;
        hot = clamp(0.95 * smoothstep(0.35, 1.2, sp) * (1.0 - foam) + 0.85 * shade * foam, 0.0, 1.0); wh = mix(0.72, 0.88, foam);
        ink = 0.75 * (1.0 - smoothstep(0.03, 0.26, g)) * (1.0 - haze);
    }
    a = smoothstep(peak - 0.75, peak + 0.15, col);
}
`;

/* Under water: beams of sunlight from the surface, and kelp in the swell. */
export const DEPTH_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float y = rp.y / ref.y, wd = ref.x / ref.y, x = rp.x / ref.y - kp[2] * wd, u = 1.0 / ref.y;
    // The beams come from a point above the water.
    float an = atan(x, y + 0.42), k = 1.0 / kp[1];
    float b = 0.55 * noise(vec2(an * 15.0 * k + 0.05 * t, 0.11 * t)) + 0.45 * noise(vec2(an * 37.0 * k - 0.07 * t, 0.15 * t + 5.0));
    b = smoothstep(0.36, 0.82, b) + 0.45 * smoothstep(0.45, 0.9, noise(vec2(an * 6.0 * k - 0.02 * t, 0.06 * t + 9.0)));
    float fall = exp(-y * (0.8 + 2.4 * kp[3])), cone = exp(-an * an * 1.5);
    float beams = kp[0] * b * fall * cone * (0.75 + 0.25 * noise(vec2(x * 3.0, y * 3.0 - 0.1 * t)));
    // The surface from below: bright, broken by the waves.
    float sz = 1.0 / (y + 0.05), su = fbm(vec2(x * sz * 0.55 + 0.05 * t, sz * 1.4 - 0.12 * t));
    float surf = smoothstep(0.14, 0.0, y) * smoothstep(0.35, 0.75, su) * exp(-x * x * 1.1);
    g = 0.05 + 0.34 * exp(-y * 2.0) * (0.35 + 0.65 * exp(-x * x * 0.9)) + 0.75 * beams + 0.75 * surf;
    float col = 0.55 * exp(-y * 1.6) + 0.75 * beams + 0.5 * surf;
    float dk = 0.75 * smoothstep(0.25, 1.05, y) * (1.0 - min(beams * 1.5, 1.0)); hot = clamp(0.45 * beams * beams + 0.75 * surf * surf, 0.0, 1.0);
    // Kelp: long stems with leaves, in three rows.
    for (int i = 0; i < 3; i++) {
        float f = float(i) / 2.0, W = mix(0.085, 0.24, f), xs = x + 3.0 + 5.0 * f, sw = (0.020 + 0.05 * f) * sin(0.32 * t + 2.2 * y + 1.5 * xs) * (1.05 - y) + 0.03 * f * sin(0.21 * t + 5.0 * y);
        float cc = floor((xs + sw) / W);
        for (int j = -1; j <= 1; j++) {
            float c = cc + float(j), h1 = hash(vec2(c, f + 2.0)), h2 = hash(vec2(c, f + 7.0));
            if (h1 > kp[5]) continue;
            float cx = (c + 0.5 + 0.5 * (h2 - 0.5)) * W, top = mix(0.40, -0.10, f) + 0.75 * h2 * h2;
            float s = y - top; if (s < 0.0) continue;
            float dx = xs + sw + 0.02 * sin(6.0 * y + 9.0 * h2) - cx, sc = mix(0.020, 0.060, f), v = s / (sc * 0.62), id = floor(v), fv = fract(v), sd = mod(id, 2.0) * 2.0 - 1.0;
            float grow = smoothstep(0.0, 4.0 * sc, s);
            float stem = smoothstep(0.030 * sc + u, 0.030 * sc - 0.3 * u, abs(dx)), leaf = 0.0;
            for (int m = 0; m < 4; m++) {
                // A leaf starts at the stem, goes out and then hangs down.
                float mm = float(m), idl = id - mm, sdl = mod(idl, 2.0) * 2.0 - 1.0, hl = hash(vec2(idl, c + 9.0)), len = sc * (1.0 + 0.7 * hl) * (0.35 + 0.65 * grow);
                float l = sdl * dx / len, vv = fv + mm;
                if (l < 0.0 || l > 1.0) continue;
                float mid = 0.15 + (2.0 + 0.9 * hl) * pow(l, 1.7) + 0.16 * sin(4.0 * l - 0.6 * t + 2.0 * idl) * l;
                float th = (0.17 + 0.62 * l) * pow(max(l * (1.0 - l) * 4.0, 0.0), 0.6) * (0.85 + 0.15 * sin(l * 34.0 + idl)), sft = 0.05 + 0.8 * u / sc;
                leaf = max(leaf, smoothstep(th + sft, th - sft, abs(vv - mid)) * (0.75 + 0.25 * smoothstep(0.02, 0.12, abs(vv - mid))));
            }
            float in_ = max(stem, leaf * grow);
            float lum = mix(0.17, 0.05, f) + 0.25 * beams * (1.0 - 0.6 * f) + 0.12 * leaf * exp(-y * 2.0);
            g = mix(g, lum, in_ * mix(0.65, 0.95, f)); dk = mix(dk, mix(0.35, 0.85, f), in_ * 0.9); col = mix(col, 0.25 + 0.5 * beams, in_ * 0.8); hot *= 1.0 - in_;
        }
    }
    float sn = 0.0;
    for (int i = 0; i < 3; i++) {
        float n = 8.0 + 9.0 * float(i);
        vec2 q = vec2(x, y) * n + vec2(0.25 * sin(0.17 * t + 2.0 * float(i)), 0.09 * t) + 11.0 * float(i), c = floor(q);
        float h = hash(c), dd = length(fract(q) - 0.25 - 0.5 * vec2(hash(c + 2.0), hash(c + 5.0)));
        sn += step(h, 0.5 * kp[4]) * smoothstep(0.06, 0.0, dd - 0.6 * n * u) * (0.12 + 0.9 * beams + 0.3 * fall);
    }
    g += 0.8 * sn; hot = clamp(hot + 0.4 * sn, 0.0, 1.0);
    a = smoothstep(peak - 0.70, peak + 0.30, col + 0.3 * sn);
    ink = dk;
}
`;

/* Jellyfish: they pulse, rise slowly and pull long threads behind them. */
export const JELLY_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q = rp / ref.y;
    float wd = ref.x / ref.y, u = 1.0 / ref.y;
    float lightT = exp(-q.y * 1.7), wv = fbm(vec2(q.x * 1.4 + 0.02 * t, q.y * 1.2 - 0.02 * t));
    g = 0.05 + 0.20 * lightT * (0.5 + wv); a = 0.35 * lightT * wv; ink = 0.45 * smoothstep(0.2, 1.0, q.y);
    hot = 0.0;
    float A = 0.0, B = 0.0, C = 0.0;
    for (int i = 0; i < 9; i++) {
        float fi = float(i);
        if (fi >= kp[0]) break;
        float h1 = hash(vec2(fi, 1.3)), h2 = hash(vec2(fi, 4.1)), dep = fi < 0.5 ? 1.0 : fract(fi * 0.618 + 0.02);
        float S = 0.115 * kp[1] * mix(0.26, 1.15, dep * dep), ph = (0.95 + 0.35 * h1) * t * kp[5] * mix(1.25, 0.9, dep) + 6.28 * h2;
        float cyc = fract(0.0065 * t * kp[5] * (0.8 + 0.4 * h1) + 0.30 + 0.55 * h2 + 0.29 * fi), wrap = 1.0 + 7.0 * S;
        vec2 ce = vec2((fract(0.70 + fi * 0.382 + 0.08 * h1) * 1.06 - 0.03) * wd + 0.05 * sin(0.05 * t + 6.0 * h1), 1.0 + 1.4 * S - cyc * wrap);
        ce.y -= 0.05 * S * sin(ph + 1.2);
        vec2 p = (q - ce) / S;
        if (abs(p.x) > 2.4 || p.y < -1.4 || p.y > 7.5) continue;
        p = rot(0.28 * sin(0.07 * t + 5.0 * h1) + 0.30 * (h2 - 0.5)) * p;
        p.y = -p.y;                                                           // y up, 0 is the widest part
        float us = u / S, pu = sin(ph), w = 1.0 + 0.13 * pu, hb = 0.86 - 0.11 * pu, soft = us * 1.5 + 0.02 + 0.05 * (1.0 - dep);
        float br = mix(0.28, 1.0, dep);
        // The bell.
        float dn = clamp(-p.y / 0.42, 0.0, 1.0), ww = w * (1.0 - (0.20 - 0.14 * pu) * dn * dn);
        float X = p.x / ww, e = length(vec2(X, max(p.y, 0.0) / hb)), lon = asin(clamp(X / sqrt(max(1.0 - pow2(max(p.y, 0.0) / hb), 0.02)), -1.0, 1.0));
        float hem = -0.40 + 0.022 * cos(lon * 16.0);
        float in_ = smoothstep(1.0 + soft, 1.0 - soft, e) * smoothstep(hem - soft, hem + soft, p.y);
        float shell = 0.16 + 0.62 * pow(clamp(e, 0.0, 1.0), 5.0) + 0.16 * smoothstep(0.55, 1.0, max(p.y, 0.0) / hb);
        float ribs = 0.12 * pow(0.5 + 0.5 * cos(lon * 14.0), 6.0) * smoothstep(0.65, -0.1, p.y);
        float rim = 0.55 * exp(-pow2((p.y - hem - 0.05) / 0.055));
        // The inner parts: soft bands that run down from the top.
        float hy = p.y / hb, org_ = (0.75 * exp(-pow2((hy - 0.36) / 0.20)) * pow2(0.5 + 0.5 * cos(lon * 5.0 + 0.6 * sin(3.0 * h1))) + 0.30 * exp(-pow2((hy - 0.55) / 0.16))) * smoothstep(1.0, 0.45, e);
        float bell = in_ * (shell + ribs + rim);
        // The arms in the middle: wide and with a wavy edge.
        float s = -p.y - 0.05, arms = 0.0, thr = 0.0;
        if (s > 0.0) {
            for (int k = 0; k < 4; k++) {
                float fk = float(k) - 1.5, ln_ = 2.1 + 0.5 * hash(vec2(fk, fi));
                float cx = fk * 0.20 * (1.0 + 0.10 * s) + (0.10 + 0.10 * s) * sin(1.5 * s - 0.8 * ph + 1.4 * fk) * min(s, 1.0);
                float wdt = 0.13 * smoothstep(ln_, 0.2, s) * (0.65 + 0.75 * noise(vec2(s * 7.0 - 0.3 * ph, fk + 9.0 * fi)));
                float dd = abs(p.x - cx);
                arms += smoothstep(wdt + soft, wdt * 0.4, dd) * (0.35 + 0.65 * noise(vec2(p.x * 16.0, s * 6.0 - 0.3 * ph + fk))) * smoothstep(ln_, 0.4, s) * smoothstep(0.0, 0.35, s);
            }
            // The threads at the edge: thin and long.
            float s2 = max(-p.y - 0.36, 0.0);
            for (int k = 0; k < 11; k++) {
                float fk = (float(k) - 5.0) / 5.0, hk = hash(vec2(fk * 9.0, fi)), len = kp[2] * (3.2 + 2.6 * hk);
                float cx = sin(fk * 1.45) * w * (0.86 - 0.16 * min(s2, 1.6)) + (0.05 + 0.075 * s2) * sin(1.15 * s2 - 0.85 * ph + 4.0 * hk) + 0.03 * s2 * sin(3.1 * s2 - ph + 9.0 * hk);
                float tw = 0.012 + 0.6 * us, dd = (p.x - cx) / tw;
                thr += step(0.001, s2) * exp(-dd * dd) * smoothstep(len, 0.0, s2) * min(0.012 / us + 0.35, 1.0);
            }
        }
        float glowB = kp[3] * exp(-dot(p - vec2(0.0, 0.1), p - vec2(0.0, 0.1)) * 0.85) * 0.28;
        A += br * (0.85 * bell + 0.55 * arms * (1.0 - 0.65 * in_) + 0.60 * min(thr, 1.0) + glowB);
        B += br * in_ * org_; C += br * (in_ * rim + 0.25 * in_ * pow(clamp(e, 0.0, 1.0), 14.0));
    }
    float sn = 0.0;
    for (int i = 0; i < 3; i++) {                                              // small particles in the water
        float n = 9.0 + 8.0 * float(i);
        vec2 w = q * n + vec2(0.10 * sin(0.2 * t + float(i)), 0.10 * t / (1.0 + float(i))) + 7.0 * float(i), c = floor(w);
        float h = hash(c), dd = length(fract(w) - 0.25 - 0.5 * vec2(hash(c + 2.0), hash(c + 5.0)));
        sn += step(h, 0.40 * kp[4]) * smoothstep(0.05, 0.0, dd - 0.6 * n * u) * 0.35;
    }
    A = 1.25 * A / (1.0 + 0.35 * A);
    g += A + 0.55 * B + sn;
    a = clamp(a + smoothstep(peak - 0.75, peak + 0.15, 0.75 * A + 0.6 * B), 0.0, 1.0);
    hot = clamp(0.55 * B + 0.45 * C + 0.10 * A + 0.5 * sn, 0.0, 1.0); ink *= 1.0 - clamp(1.6 * A, 0.0, 1.0);
}
`;

/* Dunes: real heights, so a dune hides what is behind it. Low light from
 * the side, and ripples in the sand that end before they get too fine. */
export const DUNES_FIELD = `
float dune(vec2 p) {
    vec2 w = p + vec2(0.0, 1.5 * noise(vec2(p.x * 0.42, p.y * 0.16)) + 0.55 * noise(vec2(p.x * 1.1 + 5.0, p.y * 0.4)));
    float am = 0.35 + 0.95 * noise(vec2(p.x * 0.30 + 3.0, p.y * 0.22));
    float s = fract(w.y * 0.40), h = s < 0.74 ? pow(s / 0.74, 1.35) : 1.0 - smoothstep(0.0, 1.0, (s - 0.74) / 0.26) ;
    float s2 = fract((p.y * 0.8 + p.x * 0.55 + 1.3 * noise(p * 0.7 + 9.0)) * 0.55), h2 = s2 < 0.72 ? s2 / 0.72 : (1.0 - s2) / 0.28;
    return 0.62 * am * h + 0.12 * h2 * h2 * (1.0 - 0.6 * h);
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float y = rp.y / ref.y, x = (rp.x - 0.5 * ref.x) / ref.y, u = 1.0 / ref.y, HZ = kp[1], wd = ref.x / ref.y;
    float sx = (kp[2] - 0.5) * wd, HH = kp[0];
    vec2 off = vec2(0.35 * 0.1 * t * kp[5], 0.10 * t * kp[5]);
    vec3 ro = vec3(0.0, 0.65 + 0.70 * HH, 0.0), rd = vec3(x, HZ - y, 1.05);
    vec2 so = vec2(x - sx, HZ - 0.13 - y);
    float sd = length(so), halo = exp(-sd * 3.4);
    float up = max(HZ - y, 0.0);
    float cl = smoothstep(0.45, 0.8, fbm(vec2(x * 1.1 + 0.006 * t, y * 9.0)));
    float sky_ = 0.10 + 0.34 * exp(-up * 3.2) + 0.45 * halo + 0.10 * cl * exp(-up * 2.0);
    float disc = smoothstep(0.040 + u, 0.040 - u, sd);
    g = mix(sky_, 1.0, disc); hot = 0.75 * disc; float col = 0.75 * halo + 0.40 * exp(-up * 3.5) + disc; ink = 0.45 * smoothstep(0.1, 0.8, up) * (1.0 - halo);
    if (rd.y > 0.10) { a = smoothstep(peak - 0.70, peak + 0.30, col); return; }
    // March to the first dune.
    float s = 1.2, sp = 1.2, gap = 1.0, gp = 1.0, hit = 0.0;
    for (int i = 0; i < 56; i++) {
        vec3 p = ro + rd * s;
        gap = p.y - HH * dune(p.xz + off);
        if (gap < 0.0) { hit = 1.0; break; }
        sp = s; gp = gap;
        s += max(gap * 0.50, 0.014 * s);
        if (s > 26.0 || p.y > 1.8 * HH + 0.75) { if (rd.y >= 0.0) break; }
        if (s > 34.0) break;
    }
    if (hit > 0.5) {
        for (int i = 0; i < 4; i++) { float m = mix(sp, s, 0.5); vec3 p = ro + rd * m; if (p.y - HH * dune(p.xz + off) < 0.0) s = m; else sp = m; }
        vec3 p = ro + rd * s; vec2 pp = p.xz + off;
        float e = 0.012 + 0.0025 * s, h0 = dune(pp), hx = (dune(pp + vec2(e, 0.0)) - h0) / e * HH, hz = (dune(pp + vec2(0.0, e)) - h0) / e * HH;
        // Ripples: small waves across the wind.
        float foot = s * s * u * 0.55, rf = 62.0, rw = smoothstep(0.045, 0.012, foot);
        float rp_ = (pp.y + 0.10 * hx + 0.22 * noise(pp * 3.0) + 0.05 * noise(pp * 11.0) + 0.25 * pp.x) * rf;
        float rs = cos(rp_) * 0.20 * kp[3] * rw * smoothstep(0.9, 0.2, abs(hz));
        vec3 n = normalize(vec3(-hx - 0.35 * rs, 1.0, -hz - rs)), Ld = normalize(vec3(sx * 1.4 + (sx < 0.0 ? -0.9 : 0.9), 0.42, 0.75));
        float dif = clamp(dot(n, Ld), 0.0, 1.0);
        // The shadow of the crest towards the sun.
        float sh = 1.0;
        for (int i = 1; i < 6; i++) { float q = 0.07 * float(i) * float(i) * 0.6; sh = min(sh, 1.0 + 7.0 * (p.y + Ld.y * q - HH * dune(pp + Ld.xz * q)) / (q + 0.15)); }
        sh = smoothstep(0.0, 1.0, clamp(sh, 0.0, 1.0));
        float grain = 0.5 + 0.5 * mix(0.5, h3(floor(rp) + 0.5), 0.35);
        float lit = dif * mix(0.12, 1.0, sh), haze = 1.0 - exp(-max(s - 1.8, 0.0) * 0.095 * (0.5 + 1.6 * kp[4])); haze = max(haze, smoothstep(6.0, 19.0, s));
        float I = 0.045 + 1.05 * lit * (0.80 + 0.20 * grain * 2.0 - 0.15);
        g = mix(I, sky_, haze);
        col = mix(0.25 + 0.65 * lit, 0.75 * halo + 0.40 * exp(-up * 3.5), haze);
        hot = 0.42 * smoothstep(0.55, 1.0, lit) * (1.0 - haze);
        ink = 0.85 * (1.0 - smoothstep(0.02, 0.30, I)) * (1.0 - haze);
    }
    a = smoothstep(peak - 0.70, peak + 0.30, col);
}
`;

/* Lava: plates of dark crust that drift, with light in the cracks. */
export const LAVA_FIELD = `
// The distance to the nearest crack, and the number of the plate.
vec3 crust(vec2 q) {
    vec2 c = floor(q), f = fract(q), best = vec2(0.0), bo = vec2(0.0);
    float m = 9.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
        vec2 o = vec2(float(i), float(j)), h = vec2(hash(c + o), hash(c + o + 5.7));
        vec2 r = o + 0.5 + 0.40 * sin(0.11 * t * (0.5 + h.yx) + 6.283 * h) - f;
        float d = dot(r, r);
        if (d < m) { m = d; best = r; bo = c + o; }
    }
    float e = 9.0;
    for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
        vec2 o = vec2(float(i), float(j)), h = vec2(hash(c + o), hash(c + o + 5.7));
        vec2 r = o + 0.5 + 0.40 * sin(0.11 * t * (0.5 + h.yx) + 6.283 * h) - f, dl = r - best;
        if (dot(dl, dl) > 1e-4) e = min(e, dot(0.5 * (best + r), normalize(dl)));
    }
    return vec3(e, hash(bo + 2.0), hash(bo + 9.0));
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q = rp / ref.y * kp[0] + vec2(0.030, 0.012) * t * kp[4];
    vec2 wv = vec2(fbm(q * 1.3), fbm(q * 1.3 + 8.0)) - 0.5, w2 = vec2(noise(q * 7.0), noise(q * 7.0 + 4.0)) - 0.5;
    vec2 qq = q + 0.62 * wv + 0.06 * w2;
    vec3 v1 = crust(qq), v2 = crust(qq * 2.7 + 3.0);
    float heat = clamp(0.25 + 1.3 * fbm(q * 0.55 + vec2(0.02 * t, 5.0)) - 0.35, 0.0, 1.0);
    float W = 0.012 + 0.075 * kp[1] * (0.35 + 1.1 * heat);
    float cr = exp(-max(v1.x - 0.25 * W, 0.0) / W), fine = exp(-v2.x / (0.28 * W + 0.010)) * smoothstep(0.35, 0.95, heat) * smoothstep(0.75, 0.2, v1.y);
    float near_ = exp(-v1.x / (W * 4.0 + 0.03));
    // The crust: ropes and lumps, lit from the top left.
    vec2 e = vec2(0.012, 0.012);
    vec2 rq = rot(6.28 * v1.y) * qq;
    float rp1 = fbm(vec2(rq.x * 3.0, rq.y * 10.0) + 2.0 * wv) + 0.55 * fbm(qq * 14.0), rp2 = fbm(vec2(rq.x * 3.0, rq.y * 10.0) + 2.0 * wv + e * 9.0) + 0.55 * fbm(qq * 14.0 + e * 14.0);
    float lit = clamp(0.5 + 2.4 * kp[3] * (rp1 - rp2) + 0.35 * (v1.z - 0.5), 0.0, 1.0);
    float pulse = 0.85 + 0.15 * sin(0.35 * t + 9.0 * v1.y + 3.0 * q.x);
    float glow = kp[2] * pulse * (0.95 * cr * (0.55 + 0.75 * heat) + 0.65 * fine + 0.32 * near_ * heat);
    g = 0.03 + 0.20 * lit * smoothstep(0.0, 0.12, v1.x) + 1.05 * glow;
    a = clamp(smoothstep(0.02, 0.45, glow) * mix(1.15, 0.7, peak), 0.0, 1.0);
    hot = clamp(1.25 * smoothstep(0.55, 1.25, glow), 0.0, 1.0);
    ink = 0.85 * (1.0 - lit) * (1.0 - smoothstep(0.0, 0.35, glow));
}
`;

/* Snow: six layers of flakes. The near ones are large and out of focus. */
export const SNOW_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q = rp / ref.y;
    float drift = fbm(vec2(q.x * 1.4 - 0.03 * t * kp[1], q.y * 2.2 - 0.02 * t));
    g = 0.02 + 0.10 * q.y + 0.22 * drift * drift; a = 0.0;
    for (int i = 0; i < 8; i++) {
        float f = float(i) / 7.0, sc = mix(26.0, 2.6, pow(f, 0.62));   // far to near
        vec2 w = q * sc;
        w.x -= t * kp[1] * (0.30 + 0.55 * f) + 0.40 * sin(0.30 * t + 9.0 * f + q.y * 2.5);
        w.y -= t * (0.42 + 0.30 * f);
        w.y += hash(vec2(floor(w.x), 3.0 + float(i))) * 9.0;
        vec2 c = floor(w), o = fract(w);
        float h = hash(c + 13.7 * float(i));
        if (h > kp[0] * 0.85) continue;
        float nearF = smoothstep(0.62, 1.0, f) * kp[3], sz = hash(c + 2.2);
        float R = kp[2] * mix(0.045, 0.105, sz * sz) * mix(1.0, 1.25, nearF);
        vec2 ce = 0.28 + 0.44 * vec2(hash(c + 4.4), hash(c + 6.6));
        float d = length(o - ce), pxl = sc / ref.y;
        // Far flakes are points, near flakes are soft discs out of focus.
        float sharp = 1.0 - smoothstep(max(R - pxl, 0.0), R + pxl, d);
        float fl = mix(max(0.35 * sharp, exp(-d * d / (R * R * 0.75))), 0.62 * exp(-d * d * d / (R * R * R * 1.8)), nearF);
        fl *= mix(0.40, 1.0, smoothstep(0.0, 0.55, f)) * (0.55 + 0.45 * sz);
        g += fl;
        a = max(a, h / max(kp[0] * 0.85, 0.01) > peak ? fl : 0.0);
        hot = max(hot, 0.35 * fl * (1.0 - nearF) * f);
    }
}
`;

/* Frost on a window: ferns of ice that grow from the four edges. Each fern
 * has a stem with side branches at 60 degrees, three levels deep. */
export const FROST_FIELD = `
float fern(vec2 q, float L, float n, float u, float seed) {
    float I = 0.0, len = L, w = 1.0, s = L / n;
    for (int k = 0; k < 4; k++) {
        q.y = abs(q.y);
        float x = clamp(q.x, 0.0, len), d = length(vec2(q.x - x, q.y));
        float th = (0.0026 * w + 0.0004) * (1.0 - 0.75 * x / max(len, 1e-4));
        I = max(I, (0.35 + 0.65 * w) * (1.0 - smoothstep(th, th + 1.6 * u, d)) + 0.10 * w * exp(-d / 0.005) * step(0.001, len));
        if (len < 5.0 * u) break;
        float x0 = clamp(floor((q.x - 0.577 * q.y) / s + 0.5) * s, 0.0, len);
        float sh = 0.62 + 0.55 * hash(vec2(x0 * 91.0 + float(k), seed));
        q -= vec2(x0, 0.0);
        q = vec2(0.5 * q.x + 0.866 * q.y, -0.866 * q.x + 0.5 * q.y);
        len = min((len - x0) * 0.62 * sh, s * 5.5); s *= 0.42; w *= 0.62;
    }
    return I;
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 p = rp / ref.y, sz = ref / ref.y;
    float u = 1.0 / ref.y, I = 0.0, m = 1.0 / kp[1], film = 0.0, un = unit() / ref.y;
    vec2 bend = 0.05 * (vec2(noise(p * 3.0), noise(p * 3.0 + 9.0)) - 0.5) * kp[5];
    float near_ = 9.0;
    for (int e = 0; e < 4; e++) {
        vec2 l = e == 0 ? vec2(p.x, p.y) : e == 1 ? vec2(p.x, sz.y - p.y) : e == 2 ? vec2(p.y, p.x) : vec2(p.y, sz.x - p.x);
        float side_ = e < 2 ? sz.x : sz.y, fe = float(e);
        near_ = min(near_, l.y);
        if (l.y > kp[0] * un * 1.6) continue;
        l += bend;
        float c0 = floor(l.x / m);
        for (int j = -2; j <= 2; j++) {
            float c = c0 + float(j), h1 = hash(vec2(c, 3.0 + fe)), h2 = hash(vec2(c, 13.0 + fe)), h3_ = hash(vec2(c, 23.0 + fe));
            float x0 = (c + 0.15 + 0.7 * h1) * m;
            if (x0 < -0.02 || x0 > side_ + 0.02) continue;
            // Longer near the corners, as on a real window.
            float cor = 1.0 - clamp(min(x0, side_ - x0) / (0.45 * side_), 0.0, 1.0);
            float L = kp[0] * un * (0.30 + 0.85 * h3_ * h3_ + 0.55 * cor * cor);
            float an = (h2 - 0.5) * 1.5;
            vec2 q = l - vec2(x0, -0.01), d = vec2(sin(an), cos(an));
            q = vec2(dot(q, d), dot(q, vec2(d.y, -d.x)));
            if (abs(q.y) > L * 0.6 || q.x > L * 1.05 || q.x < -0.05) continue;
            float tip = L * (1.02 - 0.30 * kp[4] * (0.5 + 0.5 * sin(0.10 * t + 6.3 * h1)));
            I = max(I, fern(q, L, kp[2], u, c + 7.0 * fe) * (0.55 + 0.45 * h2) * smoothstep(tip, tip - 0.22 * L, length(q)));
        }
    }
    float R = kp[0] * un * 0.75, n = fbm(p * 7.0 + 3.0), fine = noise(p * 170.0) * noise(p * 90.0 + 5.0);
    film = kp[3] * smoothstep(R, 0.0, near_ + 0.35 * R * (n - 0.5) * 2.0) * (0.22 + 0.30 * n + 1.1 * fine);
    float shim = 0.96 + 0.07 * sin(0.10 * t + 6.0 * noise(p * 1.5));
    g = 0.75 * I * shim + 0.55 * film * (1.0 - 0.5 * I);
    a = smoothstep(peak - 0.35, peak + 0.35, 0.55 * n + 0.45 * noise(p * 2.0 + 0.008 * t)) * smoothstep(0.02, 0.35, g);
    hot = 0.55 * I * I * smoothstep(0.80, 1.05, shim) + 0.6 * step(0.72, fine) * film;
    ink = 0.10 * smoothstep(0.1, 0.6, near_);
}
`;

/* Rain: drops on still water, seen from above. */
export const RAIN_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q = rp / ref.y, sum = vec2(0.0);
    float hit = 0.0;
    for (int i = 0; i < 5; i++) {
        float fi = float(i), sc = (1.5 + 0.8 * fi) / kp[1];
        vec2 w = rot(0.7 * fi + 0.3) * q * sc + 11.3 * fi, c = floor(w), f = fract(w) - 0.5;
        float tt = t * (0.16 + 0.05 * hash(c + fi)) + hash(c + 5.0 + fi) * 7.0, id = floor(tt), life = fract(tt);
        if (hash(c + id * 1.7 + fi) > kp[0]) continue;
        vec2 d = f - 0.16 * (vec2(hash(c + id), hash(c + id + 9.0)) - 0.5);
        float r = length(d), front = life * 0.40, x = r - front;
        float env = exp(-pow2((x + 0.055) / 0.062)) * pow(1.0 - life, 0.9) * smoothstep(0.0, 0.05, life) * smoothstep(0.49, 0.38, r);
        sum += d / max(r, 1e-3) * sin(x * 62.8 * kp[2]) * env;
        hit = max(hit, (1.0 - smoothstep(0.0, 0.018, r)) * smoothstep(0.10, 0.0, life));
    }
    vec2 sw = vec2(fbm(q * 2.4 + 0.05 * t), fbm(q * 2.4 + 7.0 - 0.04 * t)) - 0.5;
    float lit = 1.25 * dot(sum, vec2(-0.55, -0.83)), base_ = 0.20 + 0.85 * (sw.x + sw.y) * kp[3];
    g = base_ + 0.85 * max(lit, 0.0) + hit;
    a = smoothstep(0.55 * peak - 0.10, 0.55 * peak + 0.25, lit) + hit;
    ink = clamp(-lit, 0.0, 1.0);
    hot = 0.5 * smoothstep(0.65, 1.0, lit) + 0.5 * hit;
}
`;

/* Rain on glass (Plan B): macro optical raindrops on a misted rainy-night window,
 * refracting bold inverted dual-tone city bokeh lights inside convex ball lenses,
 * with a few slow meandering drops wiping glistening wet trails through the mist. */
export const GLASS_FIELD = `
// Out-of-focus rainy city street behind the window: dark sky above, balanced warm (lamp)
// and cool (accent) blurred street bokeh below.
// sharp: 0.0 = soft misted window bokeh, 1.0 = focused inverted miniature bokeh inside a drop!
// Returns vec3(luminance, accentShare, warmLampShare).
vec3 glassScene(vec2 uv, float sharp, float lightAmt, float lightSz) {
    float hor = smoothstep(0.28, 0.70, uv.y);
    float streetBand = exp(-pow2((uv.y - 0.68) / mix(0.30, 0.22, sharp)));
    float lum = mix(0.022, 0.072, hor) + 0.11 * streetBand * lightAmt;
    float accS = 0.08 * streetBand * lightAmt;
    float wrmS = 0.11 * streetBand * lightAmt;

    // Two fast 2x2 bokeh layers (zero cell clipping, balanced 50/50 warm lamp + cool accent!).
    for (int i = 0; i < 2; i++) {
        float fi = float(i);
        float n = (i == 0 ? 2.4 : 4.1) / max(lightSz, 0.35);
        vec2 w = uv * n + vec2(fi * 5.7 + 0.007 * t * (0.6 + fi), fi * 3.1);
        vec2 c0 = floor(w - 0.5);
        for (int ox = 0; ox <= 1; ox++) for (int oy = 0; oy <= 1; oy++) {
            vec2 c = c0 + vec2(float(ox), float(oy));
            vec2 id = mod(c, 251.0);
            float h = h3(id + vec2(fi * 17.3 + 1.9, 7.1));
            float cyNorm = (c.y + 0.5 - fi * 3.1) / n;
            float yProb = mix(0.18, 0.96, smoothstep(0.18, 0.58, cyNorm));
            float th = lightAmt * 0.84 * yProb;
            if (h > th) continue;

            float h2 = h3(id + vec2(13.7, fi * 23.1));
            float h3v = h3(id + vec2(41.3, fi * 11.7));
            float h4 = h3(id + vec2(67.9, fi * 31.3));
            // Keep jitter + blurred bokeh radius strictly inside 2x2 neighborhood (zero cell seams!).
            vec2 cen = c + 0.5 + 0.24 * (vec2(h2, h3v) - 0.5);
            vec2 dv = w - cen;
            float r = (0.16 + 0.14 * h4) * mix(1.04, 0.80, sharp);
            float d = length(dv) / r;
            if (d > 1.45) continue;

            // Creamy soft out-of-focus bokeh behind glass; luminous softly-feathered optical discs inside drops
            // (zero flat painted polka-dot stickers!).
            float edge = mix(0.42, 0.30, sharp);
            float disc = (1.0 - smoothstep(1.0 - edge, 1.0 + edge, d)) * mix(0.86, 0.72 + 0.28 * smoothstep(0.35, 0.88, d), sharp);
            float glow = exp(-d * d * mix(1.8, 2.4, sharp));
            float shape = mix(disc, 0.56 * disc + 0.44 * glow, sharp);
            float br = (0.44 + 0.56 * h4) * (0.91 + 0.09 * sin(0.60 * t + 30.0 * h)) * smoothstep(0.0, 0.10, th - h);
            float isWarm = step(0.50, h3(id + vec2(89.1, fi * 19.7)));
            float contrib = shape * br * mix(0.76, 1.56, sharp);
            lum += contrib;
            wrmS += contrib * isWarm;
            accS += contrib * (1.0 - isWarm);
        }
    }
    return vec3(lum, accS, wrmS);
}

void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / ref.y, wd = ref.x / ref.y;
    vec2 q = rp / ref.y;
    float lightPage = step(0.5, dot(base, vec3(0.3333)));
    float dropK = kp[0];
    float runK = kp[1];
    float lightK = kp[2];
    float lightSz = kp[3];
    float dropSz = kp[4];
    float dropStr = kp[5];
    float lightStr = kp[6];
    float T = t;

    float m = 0.0;
    vec2 n = vec2(0.0);
    vec2 dropC = q;
    float contactSh = 0.0;
    float trail = 0.0;
    float trailRim = 0.0;
    float trailWipe = 0.0;

    // 1) A few heavy meandering drops running slowly down the glass and wiping glossy clear trails (kp[1]).
    if (runK > 0.005) {
        float nc = 3.2 / max(dropSz, 0.45);
        float gx = q.x * nc;
        float cx = floor(gx), fx = fract(gx);
        float hx = h3(vec2(mod(cx, 251.0), 13.7));
        if (hx < 0.24 + 0.72 * runK) {
            float h2 = h3(vec2(mod(cx, 251.0), 47.3));
            float h3v = h3(vec2(mod(cx, 251.0), 83.1));
            // Strictly monotonic gentle stick-slip creep (smooth acceleration & hesitation).
            float spd = 0.038 + 0.028 * h2;
            float slide = spd * (T + 0.58 * sin(T * 0.52 + 19.0 * h3v));
            float cellH = 1.48;
            float gy = (q.y - slide) / cellH + 7.3 * h3v;
            float cy = floor(gy), fy = fract(gy);
            float hh = h3(vec2(mod(cx, 251.0), mod(cy, 251.0) + 5.1));
            float wig = 0.5 + 0.17 * (hh - 0.5)
                      + 0.072 * sin(q.y * 8.2 + 24.0 * hh)
                      + 0.032 * sin(q.y * 18.5 + 11.0 * h2);
            float headFy = 0.74 + 0.14 * (hh - 0.5);
            vec2 o = vec2((fx - wig) / nc, (fy - headFy) * cellH);
            float rHead = (0.0175 + 0.0095 * hh) * dropSz;

            // Smooth rounded gravity-heavy teardrop (gentle taper upward, zero pointy onion tip!).
            float upFrac = clamp(-o.y / max(rHead * 1.65, 0.004), 0.0, 1.0);
            float wScale = 1.0 - 0.34 * upFrac * upFrac;
            vec2 oo = vec2(o.x / max(wScale, 0.58), o.y * 0.80);
            float dH = length(oo) / rHead;
            float aaH = 1.25 * u / max(rHead, 0.002);
            float mmH = 1.0 - smoothstep(1.0 - aaH, 1.0 + aaH, dH);
            float shH = smoothstep(1.36, 0.65, length((o - vec2(0.0, rHead * 0.34)) / vec2(rHead * 1.04, rHead * 1.12))) * (1.0 - mmH);
            contactSh = max(contactSh, shH * 0.52);

            if (mmH > m) {
                m = mmH;
                n = oo / max(rHead, 0.002);
                dropC = q - o;
            }

            // Glossy cleared wet trail above the running drop with subtle wet-edge sheen (not a dark worm!).
            float above = clamp(-o.y / (cellH * 0.78), 0.0, 1.0);
            if (o.y < 0.0 && above < 1.0) {
                float tw = rHead * (0.56 - 0.32 * pow(above, 0.72)) * (0.86 + 0.14 * sin(q.y * 28.0 + 14.0 * hh));
                float ax = abs(o.x);
                float fadeLen = smoothstep(0.0, -rHead * 0.65, o.y) * smoothstep(1.0, 0.10, above);
                float tMask = smoothstep(tw + 2.0 * u, max(tw - 1.5 * u, 0.0), ax) * fadeLen;
                // Subtle shimmering highlight along the curved left wet meniscus edge of the water channel.
                float tSheen = exp(-pow2((o.x + tw * 0.62) / max(tw * 0.32 + 1.5 * u, u))) * fadeLen * 0.55;
                trail = max(trail, tMask);
                trailRim = max(trailRim, tSheen);
                float wZone = smoothstep(rHead * 1.22, rHead * 0.45, ax) * smoothstep(1.0, 0.15, above);
                trailWipe = max(trailWipe, wZone);

                // Tiny shimmering micro-beadlets left clinging along the cleared wet track.
                float bk = 24.0 / max(dropSz, 0.5);
                float by = floor(q.y * bk), bfy = fract(q.y * bk);
                float bh = h3(vec2(mod(by, 251.0), mod(cx, 251.0) * 7.3 + 3.1));
                if (bh < 0.44 && o.y < -rHead * 1.5) {
                    float br = (0.0030 + 0.0044 * bh) * dropSz * smoothstep(1.0, 0.30, above);
                    vec2 bo = vec2(o.x - (bh - 0.22) * rHead * 0.42, (bfy - 0.5) / bk);
                    float bd = length(vec2(bo.x, bo.y * 0.90)) / max(br, 1e-4);
                    float aaB = 1.25 * u / max(br, 0.001);
                    float bm = 1.0 - smoothstep(1.0 - aaB, 1.0 + aaB, bd);
                    if (bm > m) {
                        m = bm;
                        n = vec2(bo.x, bo.y * 0.90) / max(br, 1e-4);
                        dropC = q - bo;
                    }
                }
            }
        }
    }

    // 2) Clinging stationary raindrops across 3 natural scales (macro hero lenses, mid beads, fine mist).
    if (dropK > 0.005) {
        for (int i = 0; i < 3; i++) {
            float fi = float(i);
            float k = (i == 0 ? 6.4 : (i == 1 ? 14.8 : 31.0)) / max(dropSz, 0.45);
            vec2 w = q * k + vec2(fi * 11.7 + 2.3, fi * 7.1 + 4.9);
            vec2 c = floor(w), f = fract(w);
            vec2 id = mod(c, 251.0);
            float h = h3(id + vec2(3.3 * fi + 1.1, 9.7));
            float occ = (i == 0 ? 0.36 : (i == 1 ? 0.46 : 0.60)) * dropK;
            if (h > occ) continue;
            if (i > 0 && trailWipe > 0.42) continue;

            float h2 = h3(id + vec2(17.1, fi * 13.3));
            float h3v = h3(id + vec2(29.7, fi * 21.9));
            float h4 = h3(id + vec2(53.3, fi * 5.7));
            float life = fract(0.011 * T + h4);
            float grow = smoothstep(0.0, 0.14, life) * smoothstep(1.0, 0.84, life);
            if (grow <= 0.01) continue;

            float maxRCell = i == 0 ? 0.26 : (i == 1 ? 0.23 : 0.21);
            float rCell = mix(maxRCell * 0.48, maxRCell, pow(h2, 0.72)) * grow;
            vec2 jit = (0.46 - maxRCell) * 2.0 * (vec2(h3v, h4) - 0.5);
            vec2 o = f - 0.5 - jit;
            // Subtle gravity sag: narrower crown, heavier lower belly.
            vec2 oShape = vec2(o.x / (1.0 + 0.16 * clamp(o.y / max(rCell, 0.01), -1.0, 1.0)), o.y * 0.90);
            float d = length(oShape) / max(rCell, 0.001);
            float aa = 1.25 * k * u / max(rCell, 0.005);
            float mm = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, d);

            if (i < 2 && mm < 0.98) {
                float dSh = length((o - vec2(0.0, rCell * 0.30)) / vec2(rCell * 1.02, rCell * 1.12));
                contactSh = max(contactSh, smoothstep(1.32, 0.65, dSh) * (1.0 - mm) * (i == 0 ? 0.46 : 0.26));
            }
            if (mm > m) {
                m = mm;
                n = oShape / max(rCell, 0.001);
                dropC = q - o / k;
            }
        }
    }

    // 3) Background blurred night scene behind condensation-misted window (sharper & glossier along wet tracks!).
    float lGain = 0.45 + 0.95 * lightStr;
    float mistTex = 0.55 + 0.45 * fbv(q * 2.1 + vec2(0.004 * T, 0.0));
    float mistAmt = (1.0 - 0.80 * trail) * (0.30 + 0.22 * mistTex);
    vec3 bg = glassScene(q, 0.55 * trail, lightK, lightSz) * lGain;

    float bgG = mix(0.048 + 0.072 * mistAmt + 0.54 * bg.x, 0.024 + 0.72 * bg.x, trail * 0.78) + 0.08 * trailRim * (1.0 - lightPage);
    float bgA = clamp(bg.y * (0.90 + 0.45 * trail), 0.0, 1.0);
    float bgLamp = clamp(bg.z * (0.48 + 0.34 * trail), 0.0, 0.70);
    float bgHot = 0.20 * smoothstep(0.65, 1.35, bg.x) + 0.14 * trailRim * (1.0 - lightPage);
    // Keep wet trails glossy & subtle instead of dark opaque worms!
    float bgInk = mix(0.20, 0.05, lightPage) * (1.0 - clamp(bg.x * 1.4, 0.0, 1.0))
                + mix(0.16, 0.12, lightPage) * trail * (1.0 - clamp(bg.x * 1.5, 0.0, 1.0));
    bgG *= 1.0 - 0.36 * contactSh;
    bgInk = max(bgInk, mix(0.48, 0.22, lightPage) * contactSh);

    float sg = bgG, sa = bgA, slamp = bgLamp, sh = bgHot, sk = bgInk;

    // 4) MACRO BALL-LENS REFRACTION INSIDE EACH RAINDROP (bold upside-down bokeh orbs + crisp caustics!).
    if (m > 0.001) {
        float r2 = dot(n, n);
        float rr = sqrt(min(r2, 1.0));
        float nz = sqrt(max(1.0 - r2, 0.02));

        // Macro convex refraction: tighter FOV (~0.34) so 1-2 bold recognizable inverted bokeh orbs fill
        // the upper dome (n.y < 0 looking DOWN into bright street lights), while the lower dome looks UP into dark sky!
        vec2 refrUV = dropC - n * (0.34 / (0.68 + 0.32 * nz));
        refrUV.y = mix(refrUV.y, 0.55 - n.y * 0.36, 0.52);
        // Spherical lens transmission curves light smoothly across the water bead.
        vec3 lens = glassScene(refrUV, 1.0, lightK, lightSz) * lGain * (0.72 + 0.28 * nz);

        float rimDark = smoothstep(0.72, 0.98, rr);
        float lowerArc = smoothstep(0.22, 0.90, n.y) * smoothstep(0.52, 0.86, rr) * smoothstep(1.01, 0.88, rr);
        vec2 hiD = n - vec2(-0.34, -0.38);
        float specPin = exp(-dot(hiD, hiD) * 26.0);
        float topRim = smoothstep(0.35, 0.92, -n.y) * smoothstep(0.68, 0.92, rr) * smoothstep(1.0, 0.91, rr);
        float str = smoothstep(0.0, 0.06, dropStr) * clamp(0.72 + 0.50 * dropStr, 0.0, 1.15);
        float sMix = clamp(str, 0.0, 1.0);

        float dropG, dropA, dropLamp, dropHot, dropInk;
        if (lightPage < 0.5) {
            // Dark night window: glowing inverted bokeh in upper dome, deep dark sky in lower center,
            // crisp lower caustic crescent, sharp pinpoint specular, dark total-internal-reflection meniscus!
            float innerLum = 0.032 + 0.96 * lens.x * (1.0 - 0.52 * rimDark)
                           + 0.44 * lowerArc * (0.55 + 0.72 * clamp(lens.x, 0.0, 1.0))
                           + 0.18 * topRim + 0.90 * specPin;
            dropG = mix(bgG, clamp(innerLum, 0.0, 0.98), sMix);
            dropA = mix(bgA, clamp(lens.y * 1.25 * (1.0 - 0.38 * rimDark) + 0.28 * topRim, 0.0, 1.0), sMix);
            dropLamp = mix(bgLamp, clamp((lens.z * 0.96 + 0.32 * lowerArc * clamp(lens.z, 0.14, 1.0)) * (1.0 - 0.42 * rimDark), 0.0, 0.96), sMix);
            dropHot = clamp(0.88 * specPin + 0.44 * lowerArc + 0.52 * smoothstep(0.50, 1.20, lens.x) * (1.0 - rimDark), 0.0, 0.95) * sMix;
            dropInk = clamp(rimDark * 0.88 * (1.0 - 0.65 * specPin - 0.45 * lowerArc) + 0.26 * (1.0 - clamp(lens.x * 1.8, 0.0, 1.0)) * (1.0 - lowerArc), 0.0, 0.90) * sMix;
        } else {
            // Daylight rainy window: optically inverted shading! Upper half of drop refracts darker ground/buildings
            // below (higher g on light page = deeper shadow!), lower half refracts bright daylight sky above (low g = crisp clear white!),
            // framed by a fine dark meniscus edge + clear inverted bokeh tint!
            float dayShade = smoothstep(0.35, -0.82, n.y) * (0.34 + 0.22 * (1.0 - nz));
            float fineRim = smoothstep(0.82, 0.98, rr) * (0.52 + 0.32 * smoothstep(-0.3, 0.8, n.y));
            float clearBelly = smoothstep(-0.05, 0.80, n.y) * (1.0 - fineRim);
            float dG = clamp(dayShade * (1.0 - 0.35 * clearBelly) + fineRim + 0.38 * lens.x * (1.0 - 0.4 * fineRim), 0.02, 0.86);
            // Bright crisp upper-left window specular glint cuts cleanly to pure white paper!
            dG = mix(dG, 0.0, clamp(specPin * 0.95 + lowerArc * 0.65, 0.0, 1.0));
            dropG = mix(bgG, dG, sMix);
            dropA = mix(bgA, clamp(lens.y * 0.95 + dayShade * 0.45, 0.0, 0.85), sMix);
            dropLamp = mix(bgLamp, clamp(lens.z * 0.82 * (1.0 - 0.45 * fineRim), 0.0, 0.85), sMix);
            dropHot = clamp(fineRim * 0.38 * (1.0 - specPin), 0.0, 0.45) * sMix;
            dropInk = clamp(fineRim * 0.48 * (1.0 - 0.75 * specPin), 0.0, 0.55) * sMix;
        }

        sg = mix(sg, dropG, m);
        sa = mix(sa, dropA, m);
        slamp = mix(slamp, dropLamp, m);
        sh = mix(sh, dropHot, m);
        sk = mix(sk, dropInk, m);
    }

    g = clamp(sg, 0.0, 0.98);
    a = clamp(sa * mix(1.35, 0.6, peak), 0.0, 1.0);
    lamp = clamp(slamp, 0.0, 1.0);
    hot = clamp(sh, 0.0, 0.94);
    ink = clamp(sk, 0.0, 0.90);
    wh = 0.90;
}
`;

/* Caustics: sunlight on the floor of shallow water. The bright net is the
 * border between moving cells, bent by a slow swell. */
export const CAUSTICS_FIELD = `
float net(vec2 q, float s) {
    vec2 c = floor(q), f = fract(q);
    float a1 = 9.0, a2 = 9.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
        vec2 o = vec2(float(i), float(j)), h = vec2(hash(c + o + s), hash(c + o + s + 5.7));
        float d = length(o + 0.5 + 0.42 * sin(0.55 * t * (0.6 + 0.6 * h.yx) + 6.283 * h) - f);
        if (d < a1) { a2 = a1; a1 = d; } else if (d < a2) a2 = d;
    }
    return a2 - a1;
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q = rp / ref.y * kp[0];
    q += 0.9 * vec2(fbm(q * 0.6 + 0.05 * t), fbm(q * 0.6 + 8.0 - 0.05 * t)) + 0.10 * sin(q.yx * 3.1 + 0.4 * t);
    float k = kp[1];
    float n1 = net(q, 1.0), n2 = net(rot(0.6) * q * 1.45 + 3.0, 9.0);
    float w1 = exp(-n1 * k), w2 = exp(-n2 * k);
    float patch_ = 0.35 + 0.9 * fbm(q * 0.4 + 0.03 * t);
    float w = (0.75 * w1 + 0.45 * w2 + 1.1 * w1 * w2) * patch_;
    g = 0.10 + 0.30 * kp[2] * patch_ + 0.85 * w;
    a = smoothstep(0.75 * peak - 0.20, 0.75 * peak + 0.35, w);
    hot = 0.75 * smoothstep(0.75, 1.25, w);
}
`;

/* Embers (Plan B): few distinct glowing sparks of genuinely varied sizes rising from
 * an asymmetric hearth updraft, cooling from white-gold to deep orange via lamp and
 * extinguishing cleanly as they climb. */
export const EMBERS_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q = rp / ref.y;
    float up = 1.0 - q.y, H = kp[1];
    float smoke = fbm(vec2(q.x * 1.8 - 0.05 * t * kp[2] - up * 0.8 * kp[2], q.y * 1.5 + 0.10 * t) + 0.9 * fbm(q * 2.3 + vec2(0.0, 0.13 * t)));
    float fire = kp[4] * exp(-up / (0.13 + 0.10 * noise(vec2(q.x * 2.6, 0.5 * t)))) * (0.45 + 0.9 * fbm(vec2(q.x * 4.0, q.y * 3.0 + 0.8 * t)));
    float sm = kp[5] * smoothstep(0.40, 0.80, smoke) * exp(-up / (0.75 * H)) * 0.42;
    g = 0.75 * fire + sm; float ac = fire * 1.1 + 0.4 * sm;
    for (int i = 0; i < 10; i++) {
        float f = float(i) / 9.0, sc = mix(20.0, 3.2, f);
        vec2 w = q * sc;
        w.y += t * (0.75 + 0.75 * f);
        w.x -= kp[2] * (0.35 * t + 0.6 * up * sc * 0.4) + (0.30 + 0.25 * f) * sin(w.y * 0.75 + 0.6 * t + 5.0 * f) + 0.12 * sin(w.y * 2.3 + 11.0 * f);
        w.y += hash(vec2(floor(w.x), 3.0 + float(i))) * 9.0;
        vec2 c = floor(w), o = fract(w);
        float h = hash(c + 13.7 * float(i));
        // Fewer sparks higher up: each has its own height where it burns out.
        float life = 1.0 - smoothstep(0.25 * H, H * (0.45 + 0.9 * hash(c + 9.1)), up);
        if (h > kp[0] * 0.66 || life <= 0.0) continue;
        vec2 ce = 0.3 + 0.4 * vec2(hash(c + 4.4), hash(c + 6.6));
        vec2 dd = o - ce;
        dd.x += dd.y * (0.10 + 0.25 * kp[2]);                       // the trail leans with the wind
        dd.y *= dd.y > 0.0 ? 0.24 + 0.14 * f : 0.75;
        float R = kp[3] * mix(0.020, 0.050, hash(c + 2.2)) * mix(1.25, 0.80, f), d = length(dd);
        float fl = life * (0.60 + 0.40 * sin(t * 6.0 * (0.5 + h) + 50.0 * h)) * mix(0.55, 1.0, f);
        float s = fl * (exp(-d * d / (R * R)) + 0.26 * exp(-d / (R * 3.4)));
        g += s; ac += 1.2 * s;
        hot = max(hot, fl * exp(-d * d / (R * R * 0.55)));
    }
    // Bursts: a log falls, and a shower of sparks flies up in arcs.
    if (kp[6] > 0.005) {
        vec2 e = vec2(q.x, up);
        for (int b = 0; b < 3; b++) {
            float fb = float(b), P = 5.0 + 1.9 * fb, T = t / P + 0.37 * fb, id = floor(T), age = fract(T) * P;
            if (hash(vec2(id, 40.0 + fb)) > 0.35 + 0.65 * kp[6]) continue;
            vec2 c = vec2(ref.x / ref.y * (0.08 + 0.84 * hash(vec2(id, 7.0 + fb))), -0.03);
            for (int i = 0; i < 22; i++) {
                vec2 k = vec2(float(i) + 31.0 * fb, id);
                float h1 = hash(k), h2 = hash(k + 3.3), h3_ = hash(k + 7.7), an = 0.65 + 1.85 * h1, dr = exp(-1.15 * age);
                float life = smoothstep(0.0, 0.05, age) * (1.0 - smoothstep(0.45, 1.0, age / (1.3 + 2.6 * h3_)));
                if (life <= 0.0) continue;
                vec2 v0 = vec2(cos(an), sin(an)) * (0.35 + 0.95 * h2) * (0.55 + 0.55 * H);
                vec2 at_ = c + v0 * (1.0 - dr) / 1.15 + vec2(kp[2] * 0.035, -0.055) * age * age + 0.012 * sin(3.0 * age + 20.0 * h1);
                vec2 vel = v0 * dr + vec2(kp[2] * 0.07, -0.11) * age, tail = vel * 0.055, w = e - at_ + tail;
                float s = clamp(dot(w, tail) / max(dot(tail, tail), 1e-7), 0.0, 1.0), d = length(w - tail * s), R = 0.0017 * kp[3];
                float l = life * (0.35 + 0.65 * s) * (0.8 + 0.2 * sin(18.0 * age + 40.0 * h2));
                float sp = l * (exp(-d * d / (R * R)) + 0.22 * exp(-d / (R * 3.6)));
                g += sp; ac += 1.3 * sp; hot = max(hot, l * exp(-d * d / (R * R * 0.6)));
            }
        }
    }
    a = smoothstep(peak - 0.45, peak + 0.25, ac + 0.25) * smoothstep(0.0, 0.10, ac);
    hot = clamp(hot + 0.45 * smoothstep(0.55, 1.2, fire), 0.0, 1.0);
    ink = 0.30 * (1.0 - smoothstep(0.0, 0.4, g)) * smoothstep(0.0, 1.0, up);
}
`;

/* Above the clouds: rows of round cloud tops, lit from behind. */
export const CLOUDS_FIELD = `
// The height of a row of round tops, 0..1.
float puffs(float x, float sd) {
    float h = 0.0, am = 0.62;
    for (int o = 0; o < 3; o++) {
        float c = floor(x), f = fract(x), m = 0.0;
        for (int k = -1; k <= 1; k++) {
            float id = mod(c + float(k), 251.0), r = 0.55 + 0.45 * hash(vec2(id, sd + float(o))), e = (f - float(k) - 0.25 - 0.5 * hash(vec2(id, sd + 4.7))) / (0.95 * r);
            m = max(m, r * sqrt(max(1.0 - e * e, 0.0)));
        }
        h += am * m; am *= 0.36; x = x * 2.7 + 3.7;
    }
    return h;
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float y = rp.y / ref.y, wd = ref.x / ref.y, x = rp.x / ref.y, u = 1.0 / ref.y, H = kp[0], R = 0.055 * kp[2];
    float sd = length(vec2(x - kp[1] * wd, y - (H - 0.16))), halo = exp(-max(sd - R, 0.0) * 3.4), disc = smoothstep(R + u, R - u, sd), low = exp(-abs(y - H) * 7.0);
    g = 0.03 + 0.30 * halo * halo + 0.18 * low * (0.35 + 0.65 * halo) + sky(vec2(x, y), u, kp[5]) * (1.0 - halo) * smoothstep(H, H - 0.3, y);
    a = 0.8 * halo + 0.4 * low; ink = 0.30 * (1.0 - halo) * smoothstep(H, 0.0, y);
    g = mix(g, 0.92, disc); a = max(a, disc); hot = 0.55 * disc;
    float near_ = exp(-abs(x - kp[1] * wd) * 1.5);
    for (int i = 0; i < 6; i++) {
        float f = float(i) / 5.0, n = mix(6.5, 1.15, f), amp = mix(0.060, 0.34, f) * kp[3], mv = 0.012 * t * kp[4] * mix(0.25, 1.0, f), fi = float(i);
        float base_ = H + 0.045 + (1.18 - H) * pow(f, 1.25), top = base_ - amp * puffs((x + mv) * n + 7.3 * fi, fi), s = y - top;
        if (s < -0.02) continue;
        // Smaller round tops inside the cloud give it volume.
        float in_ = smoothstep(-0.001 - 0.010 * f, 0.002 + 0.008 * f, s), vol = 0.0, w = 0.0;
        for (int k = 1; k <= 3; k++) {
            float fk = float(k), s2 = y - (top + amp * (0.24 * fk + 0.30) - amp * 0.62 * puffs((x + mv) * n * 1.25 + 7.3 * fi + 11.7 * fk, fi + 20.0 * fk)), on = smoothstep(-0.012 - 0.02 * f, 0.012 + 0.02 * f, s2);
            vol = mix(vol, exp(-max(s2, 0.0) / (0.42 * amp + 0.001)) * (1.0 - 0.22 * fk), on); w = max(w, on);
        }
        float rim = exp(-max(s, 0.0) / (0.40 * amp + 0.001)), body = mix(rim, max(vol, 0.55 * rim), w), lit = mix(1.0, 0.42, f) * (0.30 + 0.80 * near_), tex = 0.72 + 0.56 * fbm(vec2(x + mv, y * 1.3) * n * 2.2 + 3.1 * fi);
        g = mix(g, 0.05 + 0.62 * body * lit * tex, in_); a = mix(a, clamp(body * lit * 1.15, 0.0, 1.0), in_);
        hot = mix(hot, 0.35 * rim * rim * near_ * near_ * (1.0 - f), in_); ink = mix(ink, 0.55 * (1.0 - body) * (0.35 + 0.65 * f), in_);
    }
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

/* Fireflies over a dark meadow. */
export const FIREFLIES_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / ref.y, wd = ref.x / ref.y;
    vec2 q = rp / ref.y;
    float y = q.y, mist = kp[4] * exp(-abs(y - 0.70) * 5.0) * (0.35 + 0.9 * fbm(vec2(q.x * 1.6 - 0.02 * t, y * 5.0)));
    g = 0.03 + 0.34 * mist + 0.7 * sky(q, u, kp[5]) * smoothstep(0.6, 0.1, y); a = 0.60 * mist; ink = 0.35 * (1.0 - mist);
    // The trees far away.
    float tr = 0.60 - 0.10 * fbm(vec2(q.x * 3.0, 2.0)) - 0.035 * noise(vec2(q.x * 26.0, 5.0)), it = smoothstep(-0.004, 0.004, y - tr) * smoothstep(0.80, 0.62, y);
    g = mix(g, 0.045 + 0.08 * mist, 0.8 * it); ink = max(ink, 0.55 * it * (1.0 - mist));
    for (int L = 0; L < 3; L++) {
        float f = float(L), n = 4.0 + 3.0 * (2.0 - f), size = kp[1] * mix(0.55, 1.35, f * 0.5);
        vec2 s = q * n + vec2(f * 5.3, f * 2.1), c = floor(s), r = fract(s);
        for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
            vec2 k = vec2(float(i), float(j)), id = c + k; float h = hash(id + 11.0 * f + 0.7);
            if (h > kp[0] * 0.55) continue;
            float w = 0.35 * kp[2] * t, h2 = hash(id + 3.3);
            vec2 o = 0.5 + 0.34 * vec2(sin(w * (0.6 + h2) + 40.0 * h), cos(w * (0.5 + 0.7 * h2) + 23.0 * h2) + 0.35 * sin(w * 1.7 + 9.0 * h)), d = (r - k - o) / n;
            float py = (id.y + o.y - f * 2.1) / n, on = smoothstep(-0.25, 0.75, sin(t * kp[2] * (0.7 + 0.8 * h2) + 60.0 * h)) * smoothstep(0.28, 0.52, py) * smoothstep(1.02, 0.90, py), l = length(d);
            float core = exp(-l * l / (0.0000200 * size * size)), glow = exp(-l / (0.016 * size)) + 0.30 * exp(-l / (0.050 * size));
            g += on * (0.95 * core + 0.62 * glow); a = max(a, on * clamp(core + 1.5 * glow, 0.0, 1.0)); hot = max(hot, on * core * 0.85);
        }
    }
    // Three rows of grass, the nearest row last.
    for (int L = 0; L < 3; L++) {
        float f = float(L), n = mix(75.0, 26.0, f * 0.5), hh = kp[3] * mix(0.13, 0.30, f * 0.5), xx = q.x * n + 3.7 * f, c = floor(xx), cov = 0.0;
        for (int i = -2; i <= 2; i++) {
            float id = c + float(i), h = hh * (0.45 + 0.55 * hash(vec2(id, f + 0.4))), up = (1.0 - y) / max(h, 0.001); if (up > 1.0) continue;
            float lean = (hash(vec2(id, f + 8.4)) - 0.5) * 2.2 + 0.35 * sin(t * 0.7 * kp[2] + id * 0.35 + f), cx = id + 0.5 + lean * up * up, wdt = 0.42 * (1.0 - up);
            cov = max(cov, 1.0 - smoothstep(wdt - n * u, wdt + n * u, abs(xx - cx)));
        }
        g = mix(g, 0.10 - 0.045 * f + 0.05 * mist, cov); a *= 1.0 - cov; hot *= 1.0 - cov; ink = mix(ink, 0.45 + 0.2 * f, cov);
    }
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

/* Falling petals, in three distances. */
export const PETALS_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / ref.y; vec2 q = rp / ref.y;
    float haze = fbm(q * 1.4 + vec2(0.01 * t, 0.0)); g = 0.04 + 0.07 * haze; a = 0.15 * haze; ink = 0.25 * (1.0 - haze);
    for (int L = 0; L < 4; L++) {
        float f = float(L) / 3.0, n = mix(9.0, 2.6, f), v = 0.05 * kp[2] * mix(0.5, 1.5, f), blur = kp[4] * 0.10 * f * f + 1.2 * n * u;
        vec2 s = vec2(q.x - t * v * kp[3], q.y - t * v) * n + 13.7 * float(L), c = floor(s), r = fract(s);
        for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
            // The numbers start again after 251 cells: a large number has no random part left.
            vec2 k = vec2(float(i), float(j)), id = mod(c + k, 251.0); float h = h3(id + 0.31), h2 = h3(id + 7.9), h3_ = h3(id + 19.3);
            if (h > kp[0] * 0.6) continue;
            float w = t * (0.5 + 0.8 * h2) * sqrt(kp[2]) + 30.0 * h;
            vec2 d = r - k - vec2(0.5 + 0.24 * sin(w * 0.8), 0.25 + 0.5 * h2); d = rot(w * 0.45 + 6.28 * h3_) * d / (0.30 * kp[1] * (0.7 + 0.6 * h3_));
            // The petal turns, so it looks narrow and then wide.
            float tilt = cos(w * 1.1); d.y /= 0.45 + 0.55 * abs(tilt);
            float wide = 0.66 * sqrt(max(1.0 - d.x * d.x, 0.0)) * (0.78 + 0.22 * d.x), notch = 0.20 * smoothstep(0.62, 1.0, d.x) * smoothstep(0.24, 0.0, abs(d.y));
            float e = abs(d.y) - wide + notch, b = blur / (0.30 * kp[1]), in_ = (1.0 - smoothstep(-b, b, e)) * step(abs(d.x), 1.0);
            if (in_ <= 0.0) continue;
            float vein = 0.10 * smoothstep(0.05, 0.0, abs(d.y)) * (1.0 - f), sh = 0.50 + 0.25 * d.x + 0.22 * tilt + vein, al = in_ * mix(0.62, 0.95, f) * (1.0 - 0.35 * kp[4] * f);
            g = mix(g, sh * mix(0.75, 1.15, f), al); a = mix(a, 0.62 + 0.38 * h2, al); hot = mix(hot, 0.30 * smoothstep(0.65, 0.95, sh), al); ink *= 1.0 - al;
        }
    }
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

/* A town at night: three rows of buildings with windows. */
export const CITY_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / ref.y, y = rp.y / ref.y, x = rp.x / ref.y;
    float glow = exp(-max(0.92 - y, 0.0) * 2.6) * kp[3];
    g = 0.03 + 0.42 * glow + sky(vec2(x, y), u, kp[4]) * (1.0 - 0.8 * glow) * smoothstep(0.8, 0.3, y); a = 0.75 * glow; ink = 0.35 * (1.0 - glow);
    for (int L = 0; L < 3; L++) {
        float f = float(L), n = mix(15.0, 6.0, f * 0.5), xx = (x + 0.006 * t * kp[5] * (0.3 + 0.7 * f)) * n + 17.0 * f, c = mod(floor(xx), 251.0), r = fract(xx), h1 = hash(vec2(c, 2.0 + f)), h2 = hash(vec2(c, 9.0 + f));
        float gapw = 0.05 * h2, tall = kp[0] * mix(0.52, 0.34, f * 0.5) * (0.35 + 0.65 * h1 * h1 + 0.25 * h2), top = 1.0 - tall;
        // Some buildings have a smaller top floor or a mast.
        if (h2 > 0.55) top -= 0.025 * step(abs(r - 0.5), 0.28) * kp[0];
        float mast = h2 > 0.80 ? (1.0 - smoothstep(0.6 * lw(), 0.6 * lw() + 1.0, abs(r - 0.5) / n / u)) * step(top - 0.05 * kp[0], y) : 0.0;
        float in_ = max(smoothstep(-u, u, y - top) * step(gapw, r) * step(r, 1.0 - gapw), mast);
        if (in_ <= 0.0) continue;
        float shade = mix(0.13, 0.035, f * 0.5) + 0.10 * glow * (1.0 - f * 0.4) * smoothstep(top + 0.25, 1.0, y);
        vec2 wn = vec2(floor(5.0 + 5.0 * h1), 0.0), cell = vec2((r - gapw) / (1.0 - 2.0 * gapw) * wn.x, (y - top - 0.012) * mix(95.0, 46.0, f * 0.5)), wi = floor(cell), wf = fract(cell);
        float hw = hash(wi + vec2(c * 3.7, 31.0 * f)), change = step(0.5, fract(hw * 7.0 + 0.012 * t * kp[5])), on = step(1.0 - 0.62 * kp[1], hw) * mix(1.0, change, 0.35) * step(0.0, cell.y) * (1.0 - mast);
        vec2 ew = vec2(wn.x * n * u, mix(95.0, 46.0, f * 0.5) * u) * 0.7;
        float win = smoothstep(0.20 - ew.x, 0.20 + ew.x, wf.x) * smoothstep(0.80 + ew.x, 0.80 - ew.x, wf.x) * smoothstep(0.25 - ew.y, 0.25 + ew.y, wf.y) * smoothstep(0.78 + ew.y, 0.78 - ew.y, wf.y) * on, br = 0.45 + 0.55 * fract(hw * 13.0);
        g = mix(g, shade + win * br * mix(0.55, 0.85, f * 0.5) * kp[2], in_); a = mix(a, win * mix(0.5, 1.0, fract(hw * 29.0)) + 0.35 * glow * (1.0 - 0.4 * f), in_); hot = mix(hot, 0.45 * win * step(0.7, br), in_); ink = mix(ink, (0.25 + 0.30 * f) * (1.0 - win), in_);
        float lamp = mast * exp(-pow2((y - top + 0.05 * kp[0]) / 0.004)) * (0.5 + 0.5 * sin(1.6 * t + 20.0 * h1)); g += lamp; a = max(a, lamp); hot = max(hot, 0.4 * lamp);
    }
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

/* ---- Added in version 1.2.0 ---- */
/* A lighthouse on a headland. Its beam turns through the mist. */
export const LIGHTHOUSE_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / ref.y, wd = ref.x / ref.y; vec2 q = rp / ref.y; float H = 0.74, T = 0.42 * t * kp[1], sz = kp[4];
    float X = kp[0] * wd, foot = H - 0.10 * sz; vec2 L = vec2(X, foot - 0.335 * sz), d = q - L;
    float mist = 0.55 + 0.95 * fbv(vec2(q.x * 1.5 - 0.025 * t, q.y * 3.2 + 0.01 * t)), low = exp(-abs(q.y - H) * 6.0);
    g = 0.03 + 0.16 * low * mist + sky(q, u, kp[3]) * smoothstep(H, H - 0.35, q.y); a = 0.35 * low; ink = 0.35 * (1.0 - low);
    // The beam turns: to the side it is long and thin, to you it is short and wide.
    float beam = 0.0, cs = cos(T), sn = sin(T);
    for (int i = 0; i < 2; i++) {
        float s = i == 0 ? 1.0 : -1.0, c = cs * s, f = sn * s, al = d.x * sign(c), sp = 0.035 + 0.30 * pow(abs(f), 3.0), w = 0.008 + sp * max(al, 0.0);
        beam += smoothstep(-0.004, 0.010, al) * exp(-d.y * d.y / (w * w)) * exp(-max(al, 0.0) * (0.75 / max(abs(c), 0.12))) * (0.35 + 0.65 * abs(c)) * step(0.0, abs(c) - 0.02);
        beam += 1.5 * pow(max(-f, 0.0), 60.0) * exp(-length(d) * 7.0);
    }
    beam *= kp[2] * mist; float lamp = exp(-length(d) * 38.0) + 0.35 * exp(-length(d) * 9.0);
    g += 0.80 * beam + lamp; a = max(a, clamp(1.1 * beam + lamp, 0.0, 1.0)); hot = clamp(0.75 * exp(-length(d) * 60.0) + 0.22 * beam * beam, 0.0, 1.0); ink *= 1.0 - clamp(beam + lamp, 0.0, 1.0);
    // The sea, with the light of the lamp in it.
    float y = q.y - H;
    if (y > 0.0) {
        float z = 0.05 / (y + 0.012), wv = vn(vec2(q.x * z * 9.0 + 0.25 * t, z * 22.0 + 0.5 * t)) * 0.6 + vn(vec2(q.x * z * 21.0 - 0.3 * t, z * 47.0 + 0.8 * t)) * 0.4;
        float path = exp(-abs(q.x - X) / (0.05 + 0.55 * y)) * exp(-y * 3.0), side_ = 0.0; side_ = exp(-y * 9.0) * abs(cs) * kp[2];
        float li = smoothstep(0.52, 0.78, wv); g = 0.06 + 0.10 * wv * exp(-y * 4.0) + li * (0.75 * path * (0.5 + 0.5 * abs(cs)) + 0.30 * side_); a = li * (path + 0.5 * side_) + 0.12; hot = 0.35 * li * path; ink = 0.45 * (1.0 - li * path);
    }
    // The headland.
    float dx = (q.x - X) / (0.46 * sz), top = foot + 0.10 * sz * smoothstep(0.12, 1.0, abs(dx)) * 1.15 + 0.014 * (vn(vec2(q.x * 22.0, 3.0)) - 0.5) + 0.03 * sz * (vn(vec2(q.x * 7.0, 8.0)) - 0.5) * smoothstep(0.1, 0.4, abs(dx));
    float rock = smoothstep(-u, u, q.y - top) * step(abs(dx), 1.0) * smoothstep(H + 0.018 + u, H + 0.018, q.y - 0.012 * vn(vec2(q.x * 30.0, 1.0)));
    float rl = exp(-(q.y - top) * 30.0) * exp(-abs(dx) * 2.5); g = mix(g, 0.05 + 0.30 * rl, rock); a = mix(a, 0.6 * rl, rock); hot *= 1.0 - rock; ink = mix(ink, 0.75 * (1.0 - rl), rock);
    // The tower: a tapered wall with two bands, a gallery and a lamp room.
    float ty = (foot + 0.01 - q.y) / (0.345 * sz), hw = sz * mix(0.034, 0.019, clamp(ty, 0.0, 1.0)), wall = smoothstep(u, -u, abs(d.x) - hw) * step(0.0, ty) * step(ty, 0.93);
    float rnd = clamp(d.x / hw, -1.0, 1.0), band = step(0.28, ty) * step(ty, 0.46) + step(0.64, ty) * step(ty, 0.80), sh = 0.16 + 0.34 * sqrt(1.0 - rnd * rnd) * (0.75 - 0.35 * rnd);
    g = mix(g, sh * mix(1.35, 0.85, band), wall); a = mix(a, band * 0.95, wall); hot *= 1.0 - wall; ink = mix(ink, 0.0, wall);
    float gal = smoothstep(u, -u, abs(d.x) - 0.029 * sz) * smoothstep(0.0055 * sz + u, 0.0055 * sz, abs(q.y - L.y - 0.019 * sz)); g = mix(g, 0.22, gal); a *= 1.0 - gal; hot *= 1.0 - gal;
    float roof = smoothstep(u, -u, abs(d.x) - 0.020 * sz * clamp((q.y - L.y + 0.040 * sz) / (0.024 * sz), 0.0, 1.0)) * step(q.y, L.y - 0.016 * sz) * step(L.y - 0.040 * sz, q.y); g = mix(g, 0.20, roof); a *= 1.0 - roof; hot *= 1.0 - roof;
    float room = smoothstep(u, -u, abs(d.x) - 0.013 * sz) * smoothstep(0.015 * sz + u, 0.015 * sz, abs(d.y)); g = mix(g, 1.0, room); a = max(a, room); hot = max(hot, 0.9 * room);
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

/* Koi in a pond, from above. */
export const KOI_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / ref.y, wd = ref.x / ref.y; vec2 q = rp / ref.y; float T = 0.09 * t * kp[2];
    vec2 rf = vec2(0.0); float ring = 0.0;
    for (int i = 0; i < 4; i++) {   // rings on the water
        float fi = float(i), k = t * 0.11 + fi * 0.27, c = mod(floor(k), 241.0), f = fract(k); vec2 e = q - vec2(wd * h3(vec2(c, fi + 0.4)), h3(vec2(c, fi + 7.4))); float l = length(e), w = (l - 0.42 * f) * 38.0, am = (1.0 - f) * exp(-w * w * 0.06) * kp[4];
        ring += am * cos(w * 1.6); rf += e / max(l, 0.001) * am * sin(w * 1.6) * 0.006;
    }
    vec2 qq = q + rf + 0.004 * vec2(sin(q.y * 21.0 + 0.8 * t), cos(q.x * 19.0 + 0.7 * t));
    float dp = fbv(qq * 1.7 + 0.012 * t), n1 = vn(qq * 7.0 + 0.10 * t), n2 = vn(qq * 7.6 - 0.09 * t + 5.0), ca = pow(1.0 - abs(n1 - n2), 16.0) * smoothstep(0.25, 0.75, dp);
    g = 0.05 + 0.20 * dp + 0.15 * ca + 0.10 * ring; a = 0.55 * dp + 0.4 * ca; ink = 0.40 * (1.0 - dp); hot = 0.0;
    for (int i = 0; i < 14; i++) {
        float fi = float(i); if (fi >= kp[0]) break;
        float h1 = h3(vec2(fi, 1.3)), h2 = h3(vec2(fi, 5.7)), h4 = h3(vec2(fi, 9.1)), S = 0.105 * kp[1] * (0.65 + 0.6 * h1), w = T * (0.75 + 0.5 * h2) * (h4 > 0.5 ? 1.0 : -1.0) + 40.0 * h4, k2 = 0.62 + 0.3 * h1;
        vec2 A = vec2((0.22 + 0.30 * h2) * wd, 0.20 + 0.26 * h4), c = vec2(wd * (0.5 + 0.20 * (h1 - 0.5)), 0.5 + 0.2 * (h2 - 0.5)) + A * vec2(sin(w), sin(k2 * w + 6.3 * h1)), v = A * vec2(cos(w), k2 * cos(k2 * w + 6.3 * h1)) * (h4 > 0.5 ? 1.0 : -1.0);
        vec2 dir = normalize(v + 0.0001), e = (qq - c) / S; if (dot(e, e) > 3.6) continue;
        float x = dot(e, dir), y = dot(e, vec2(-dir.y, dir.x)), bw = t * 2.6 * kp[2] * (0.7 + 0.5 * h2) + 30.0 * h1; y += 0.13 * (1.0 - x) * (1.0 - x) * 0.35 * sin(2.1 * x + bw) - 0.02 * sin(bw);
        float b = 1.5 * u / S, W = 0.235 * sqrt(max(1.0 - x * x, 0.0)) * mix(0.35, 1.0, smoothstep(-1.15, 0.15, x)), body = smoothstep(b, -b, abs(y) - W) * step(abs(x), 1.0);
        float tx = clamp((-0.72 - x) / 0.62, 0.0, 1.0), tail = smoothstep(b, -b, abs(y) - 0.05 - 0.24 * tx) * step(x, -0.72) * smoothstep(-b, b, x + 1.42 - 0.30 * (1.0 - min(abs(y) / 0.28, 1.0)));
        vec2 fn = rot(-0.85) * (vec2(x - 0.30, abs(y) - 0.25)) / vec2(0.09, 0.21); float fin = smoothstep(1.0 + 4.0 * b, 1.0 - 4.0 * b, length(fn));
        vec2 so = qq - c - vec2(0.018, 0.026); e = so / S; float sx = dot(e, dir), sy = dot(e, vec2(-dir.y, dir.x)); float shd = exp(-6.0 * max(length(vec2(sx * 0.95, sy * 3.2)) - 0.75, 0.0));
        g *= 1.0 - 0.6 * shd; ink = max(ink, 0.7 * shd);
        float thin = max(tail, fin) * (1.0 - body) * (0.55 + 0.25 * sin(26.0 * atan(y, x + 0.4))); g = mix(g, 0.50, thin); a = mix(a, 0.45 + 0.4 * h2, thin); ink *= 1.0 - thin;
        float pt = smoothstep(0.50, 0.58, vn(vec2(x * 2.3 + 19.0 * h1, y * 3.0 + 7.0 + 11.0 * h2)) + 0.22 * (h4 - 0.4) * 2.0 * kp[5]), rn = 1.0 - pow2(abs(y) / max(W, 0.02)), sc_ = 0.94 + 0.06 * sin(x * 60.0) * sin(y * 70.0);
        float eye = smoothstep(0.035 + b, 0.035 - b, length(vec2(x - 0.76, abs(y) - 0.105)));
        g = mix(g, (0.42 + 0.50 * rn) * sc_ * (1.0 - 0.8 * eye), body); a = mix(a, pt, body); hot = mix(hot, (0.10 + 0.32 * rn * rn) * (1.0 - 0.8 * pt) * (1.0 - eye), body); ink *= 1.0 - body;
    }
    // Leaves of water lilies, on top.
    vec2 s = q * 2.6 + vec2(0.012 * t, 3.0), c = floor(s), r = fract(s);
    for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
        vec2 k = vec2(float(i), float(j)), id = mod(c + k, 251.0); float h = h3(id + 0.6), h2 = h3(id + 3.9); if (h > kp[3] * 0.6) continue;
        vec2 e = r - k - 0.25 - 0.5 * vec2(h2, h3(id + 8.2)); float R = 0.17 + 0.22 * h2, l = length(e), an = atan(e.y, e.x) + 6.28 * h + 0.03 * sin(0.4 * t + 9.0 * h), b = 3.0 * u;
        an = mod(an + 3.14159, 6.28318) - 3.14159; float leaf = smoothstep(b, -b, l - R * (1.0 + 0.02 * sin(9.0 * an))) * smoothstep(-0.02, 0.02, abs(an) - 0.16), vein = pow(abs(cos(an * 6.0)), 40.0) * smoothstep(0.0, R, l) + 0.0;
        float rim = smoothstep(R * 0.88, R, l); g = mix(g, 0.15 + 0.16 * h2 + 0.10 * vein + 0.16 * rim, leaf); a = mix(a, 0.55 + 0.3 * h2, leaf); hot *= 1.0 - leaf; ink *= 1.0 - leaf;
        ink = max(ink, 0.45 * (1.0 - leaf) * exp(-max(length(e - 0.035) - R, 0.0) * 26.0));
    }
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

/* Hot-air balloons over misty hills. */
export const BALLOONS_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / ref.y, wd = ref.x / ref.y; vec2 q = rp / ref.y; float H = 0.72, sx = kp[3] * wd; vec2 sun = vec2(sx, H - 0.10);
    float sd = length(q - sun), halo = exp(-sd * 2.4), low = exp(-abs(q.y - H) * 3.6), cl = fbv(vec2(q.x * 1.2 - 0.008 * t, q.y * 4.5)); cl = smoothstep(0.45, 0.85, cl);
    float disc = smoothstep(0.042 + u, 0.042 - u, sd); g = 0.04 + 0.34 * halo + 0.16 * low + 0.12 * cl * (0.4 + halo); a = 0.85 * halo + 0.35 * low + 0.2 * cl; g = mix(g, 0.95, disc); a = max(a, disc); hot = 0.55 * disc + 0.15 * halo * halo; ink = 0.35 * (1.0 - halo) * (1.0 - low);
    // The hills, each with mist at its foot.
    for (int i = 0; i < 4; i++) {
        float f = float(i) / 3.0, n = mix(3.6, 1.3, f), top = H - 0.04 + 0.075 * float(i) - mix(0.09, 0.15, f) * kp[4] * (fbv(vec2(q.x * n + 11.0 * f + 0.0008 * t, 3.0 + f)) - 0.25), s = q.y - top, in_h = smoothstep(-u, u, s), ms = exp(-s * mix(16.0, 7.0, f));
        float li = (0.35 + 0.9 * exp(-abs(q.x - sx) * 1.3)); g = mix(g, (0.24 - 0.16 * f) * (0.35 + 0.65 * (1.0 - ms)) * li + 0.05 * exp(-s * 90.0) * li + 0.16 * smoothstep(0.02, 0.16, s) * (1.0 - f) * li, in_h); a = mix(a, 0.55 * (1.0 - 0.6 * f) * li, in_h); hot *= 1.0 - in_h; ink = mix(ink, 0.30 + 0.45 * f, in_h);
    }
    for (int i = 0; i < 12; i++) {
        float fi = float(i); if (fi >= kp[0]) break;
        float f = kp[0] > 1.5 ? fi / (kp[0] - 1.0) : 1.0, h1 = h3(vec2(fi, 2.2)), h2 = h3(vec2(fi, 7.6)), h4 = h3(vec2(fi, 4.9)), R = mix(0.020, 0.098, f * f) * kp[1] * (0.85 + 0.3 * h2), dr = 0.0035 * t * kp[2] * (0.35 + f) + fi * 0.618;
        vec2 c = vec2(fract(dr) * (wd + 0.5) - 0.25, mix(0.52, 0.30, f) + 0.30 * (h1 - 0.5) + 0.010 * sin(0.21 * t * kp[2] + 30.0 * h2)), d = (q - c) / R; if (abs(d.x) > 1.3 || d.y < -1.3 || d.y > 2.2) continue;
        float b = u / R, s = clamp((d.y - 0.30) / 1.0, 0.0, 1.0), w = d.y < 0.30 ? sqrt(max(1.0 - d.y * d.y, 0.0)) : 0.954 - 0.734 * s * (0.62 + 0.38 * s), env = smoothstep(b, -b, abs(d.x) - w) * step(d.y, 1.30);
        float lon = asin(clamp(d.x / max(w, 0.01), -1.0, 1.0)), gore = lon * 5.0 / 3.14159 * 1.6 + 0.5, st = h4 < 0.5 ? step(0.5, fract(gore * 0.5 + 0.25)) : (h4 < 0.75 ? step(0.5, fract((d.y + 0.12 * abs(fract(gore) - 0.5)) * 1.7)) : smoothstep(0.30, 0.26, abs(d.y - 0.05 + 0.25 * (abs(fract(gore) - 0.5) - 0.25))));
        float sg = sign(sx - c.x), li = 0.42 + 0.42 * sg * sin(lon) * 0.9 + 0.16 * d.y, seam = 1.0 - 0.25 * smoothstep(0.42, 0.5, abs(fract(gore) - 0.5)), fl = smoothstep(0.72, 0.95, sin(0.5 * t * kp[2] + 40.0 * h1)), burn = fl * exp(-max(1.25 - d.y, 0.0) * 1.8), fog = mix(0.55, 1.0, f);
        g = mix(g, (clamp(li, 0.30, 1.0) * seam * mix(1.0, 0.80, st) + 0.55 * burn) * fog, env); a = mix(a, clamp(st * 0.95 + 0.7 * burn, 0.0, 1.0), env); hot = mix(hot, 0.5 * burn + 0.22 * (1.0 - st) * smoothstep(0.6, 1.0, li), env); ink *= 1.0 - env;
        float bs = smoothstep(b, -b, abs(d.x) - 0.15) * smoothstep(b, -b, abs(d.y - 1.80) - 0.13), rp_ = smoothstep(1.2 * b + 0.012, 0.012, abs(abs(d.x) - mix(0.21, 0.14, clamp((d.y - 1.30) / 0.4, 0.0, 1.0)))) * step(1.30, d.y) * step(d.y, 1.70), m = max(bs, 0.7 * rp_);
        g = mix(g, 0.13 + 0.12 * fl, m); a *= 1.0 - 0.7 * m; hot *= 1.0 - m; ink = mix(ink, 0.35, m);
    }
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

/* Paper lanterns rise over still water. */
export const LANTERNS_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / ref.y; vec2 q = rp / ref.y; float W = kp[3], y = q.y - W, wet = smoothstep(-u, u, y), dim_ = 1.0;
    // Below the water line the picture is a mirror with small waves.
    if (y > 0.0) { float z = 0.05 / (y + 0.02); q.y = W - y * 1.05; q.x += (vn(vec2(q.x * 7.0, z * 26.0 + 0.7 * t)) - 0.5) * (0.012 + 0.10 * y); q.y += (vn(vec2(q.x * 4.0, z * 32.0 - 0.6 * t)) - 0.5) * 0.10 * y; dim_ = 0.62 * exp(-y * 0.9); }
    float low = exp(-abs(y) * 5.0); g = 0.03 + 0.10 * low + 0.8 * sky(q, u, kp[4]) * (1.0 - wet); a = 0.4 * low; ink = 0.35 * (1.0 - low);
    float hl = W - 0.012 - 0.085 * fbv(vec2(q.x * 2.1, 4.0)), hill = smoothstep(-u, u, q.y - hl); g = mix(g, 0.055, hill); a *= 1.0 - 0.8 * hill; ink = mix(ink, 0.55, hill);
    for (int L = 0; L < 4; L++) {
        float f = float(L) / 3.0, n = mix(13.0, 3.3, f), v = 0.016 * kp[2] * mix(0.6, 1.3, f); vec2 s = vec2(q.x + 0.006 * t * v * 30.0, q.y + t * v) * n + 17.3 * float(L), c = floor(s), r = fract(s);
        for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
            vec2 k = vec2(float(i), float(j)), id = mod(c + k, 251.0); float h = h3(id + 0.9), h2 = h3(id + 6.1); if (h > kp[0] * 0.42) continue;
            float sw = 0.6 * t * (0.6 + 0.6 * h2) + 40.0 * h; vec2 o = vec2(0.5 + 0.24 * sin(0.4 * sw) * h2, 0.35 + 0.3 * h2), d = rot(0.10 * sin(sw)) * (r - k - o) / (0.20 * kp[1] * (0.75 + 0.5 * h2));
            float py = (id.y + o.y), at_ = smoothstep(W - 0.02, W - 0.10, q.y + 0.0), b = 1.3 * n * u / 0.2 + 0.03, ty = clamp((d.y + 1.15) / 2.3, 0.0, 1.0), w = 0.80 * (1.0 - 0.20 * ty) * (1.0 - 0.45 * pow(1.0 - ty, 7.0));
            float bd = smoothstep(b, -b, abs(d.x) - w) * smoothstep(b, -b, abs(d.y) - 1.15), l = length(d * vec2(1.0, 0.8)), glow = exp(-max(l - 0.6, 0.0) * 1.7) * 0.42, fk = 0.90 + 0.10 * sin(3.1 * t + 60.0 * h);
            float fire = exp(-length((d - vec2(0.0, 0.85)) * vec2(1.0, 0.62)) * 1.35), rib = 1.0 - 0.10 * smoothstep(0.35, 0.5, abs(fract(d.x * 1.9 + 0.5) - 0.5)), al = mix(0.65, 1.0, f) * at_;
            g += glow * al * fk * (1.0 - bd); a = max(a, glow * 1.6 * al * (1.0 - bd)); g = mix(g, (0.42 + 0.75 * fire) * rib * fk, bd * al); a = mix(a, 0.98, bd * al); hot = mix(hot, 0.85 * fire * fire * fk + 0.05, bd * al); ink *= 1.0 - max(bd, min(glow * 2.0, 1.0)) * al;
        }
    }
    g *= dim_; a *= mix(1.0, dim_, 0.5); hot *= dim_; ink = max(ink, 0.35 * wet * (1.0 - clamp(2.0 * g, 0.0, 1.0)));
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

/* Soap bubbles with colours that move over their skin. */
export const BUBBLES_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / ref.y; vec2 q = rp / ref.y; float hz = fbv(q * 1.2 + 0.01 * t); g = 0.03 + 0.10 * hz; a = 0.30 * hz; ink = 0.25 * (1.0 - hz);
    for (int L = 0; L < 4; L++) {
        float f = float(L) / 3.0, n = mix(7.5, 1.9, f), v = 0.018 * kp[2] * mix(0.6, 1.3, f); vec2 s = vec2(q.x - 0.25 * t * v, q.y + t * v) * n + 11.9 * float(L), c = floor(s), r = fract(s);
        for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
            vec2 k = vec2(float(i), float(j)), id = mod(c + k, 251.0); float h = h3(id + 0.7), h2 = h3(id + 5.3); if (h > kp[0] * 0.55) continue;
            float R = 0.36 * kp[1] * (0.45 + 0.6 * h2), w = 0.5 * t * (0.5 + 0.6 * h2) + 40.0 * h; vec2 d = (r - k - 0.5 - 0.14 * vec2(sin(w), cos(0.8 * w))) / R; d *= 1.0 + 0.025 * vec2(sin(1.7 * w), -sin(1.7 * w));
            float l = length(d), b = n * u / R; if (l > 1.0 + 2.0 * b) continue;
            float in_b = smoothstep(1.0 + b, 1.0 - b, l), nz = sqrt(max(1.0 - l * l, 0.0)), fr = pow(1.0 - nz, 2.6), film = vn(d * 1.6 + vec2(0.12 * t, 9.0 * h)) + 0.8 * d.y + 0.9 * l * l, bnd = 0.5 + 0.5 * sin(9.0 * film + 0.3 * t + 20.0 * h);
            float s1 = exp(-dot((d - vec2(-0.45, -0.52)) * vec2(1.0, 1.5), (d - vec2(-0.45, -0.52)) * vec2(1.0, 1.5)) * 38.0), s2 = exp(-dot(d - vec2(0.42, 0.52), d - vec2(0.42, 0.52)) * 60.0), arc = smoothstep(0.80, 0.86, l) * smoothstep(0.95, 0.90, l) * smoothstep(0.55, 0.95, dot(d / max(l, 0.01), normalize(vec2(-0.6, -0.8))));
            float al = in_b * mix(0.55, 1.0, f) * kp[3]; g += al * (0.95 * fr * (0.55 + 0.45 * bnd) + 0.05 + 0.9 * s1 + 0.5 * s2 + 0.45 * arc); a = mix(a, clamp(bnd * 1.05, 0.0, 1.0), al * clamp(fr * 1.6 + 0.35, 0.0, 1.0)); hot = max(hot, al * (0.85 * s1 + 0.45 * s2 + 0.4 * arc + 0.18 * fr)); ink *= 1.0 - 0.5 * al * fr;
        }
    }
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

/* Autumn leaves (Plan B): clean twilight autumn air with three distinct botanical
 * species (sharp-toothed maple, scalloped oak, fluted ginkgo), sculpted 3D bent
 * surfaces with crisp branching veins, varied autumn hues, and cinematic DoF. */
export const AUTUMN_FIELD = `
// Evaluate one of 3 unmistakable botanical leaves in local leaf space p (stem down, tip up).
// kind: 0 = sharp-toothed 5-lobed sugar maple, 1 = scalloped oak, 2 = cleft fluted ginkgo.
// Returns vec4(bladeMask, stemMask, veinStrength, curvedHeightZ).
vec4 autumnLeaf(vec2 p, float kind, float blur, float bendSeed) {
    // Organic 3D curvature warp (subtle longitudinal arch & gentle cross-blade twist).
    float curlSign = bendSeed > 0.5 ? 1.0 : -1.0;
    float curlA = 0.14 * (bendSeed - 0.5);
    vec2 pw = vec2(p.x + curlA * p.y * p.y, p.y - 0.07 * p.x * p.x);
    float blade = 0.0, vein = 0.0, stem = 0.0, zSurf = 0.0;

    if (kind < 0.5) {
        // --- KIND 0: CLASSIC SHARP-TOOTHED SUGAR MAPLE LEAF ---
        // Broad webbed palmate body + 5 sharp pointed triangular-ovate lobes with authentic maple side teeth!
        vec2 c = pw + vec2(0.0, 0.26);
        float dBest = 9.0;
        // 5 overlapping pointed serrated maple lobes (central tall, 2 broad upper-lateral, 2 shorter lower-lateral).
        for (int m = 0; m < 5; m++) {
            float sgn = (m == 1 || m == 3) ? 1.0 : -1.0;
            float an = m == 0 ? 0.0 : (m < 3 ? 0.90 * sgn : 1.78 * sgn);
            float len = m == 0 ? 1.04 : (m < 3 ? 0.90 : 0.54);
            vec2 e = rot(an) * c;
            float s = e.y / len;
            // Broad maple shoulder + 2 crisp triangular maple side-teeth tapering cleanly to a sharp apex!
            float sc = clamp(s, 0.0, 1.0);
            float baseW = (m < 3 ? 0.44 : 0.36) * len * pow(max(sc + 0.05, 0.0), 0.42) * pow(max(1.0 - sc, 0.0), 0.72);
            // Authentic jagged maple lobe teeth (sharp outer tooth pairs along upper 60% of main lobes!).
            float teeth = m < 3 ? (0.095 * len * pow(max(1.0 - abs(sc - 0.52) / 0.16, 0.0), 1.4)
                                 + 0.068 * len * pow(max(1.0 - abs(sc - 0.74) / 0.13, 0.0), 1.4)) : 0.0;
            float w = baseW + teeth;
            float dLobe = max(abs(e.x) - w, max(-e.y - 0.05 * len, e.y - len));
            dBest = min(dBest, dLobe);
            // Palmate primary rib & chevron secondary veins inside each lobe!
            if (s > -0.02 && s < 0.98 && abs(e.x) < w + 0.05) {
                float pV = exp(-abs(e.x) * (m < 3 ? 42.0 : 52.0)) * smoothstep(0.98, 0.70, s);
                float subV = m < 3 ? (exp(-abs(fract((s - abs(e.x) * 1.15) * 4.5) - 0.5) * 20.0)
                           * smoothstep(w, w * 0.45, abs(e.x)) * smoothstep(0.10, 0.28, s) * 0.55) : 0.0;
                vein = max(vein, max(pV, subV));
            }
        }
        // Broad palmate central web connecting the lobes softly (eliminates skinny banana-finger gaps!).
        float webD = length((c - vec2(0.0, 0.20)) * vec2(0.88, 1.10)) - 0.42;
        dBest = min(dBest, webD);
        // Clean shallow cordate basal notch where petiole enters.
        float notchD = 0.16 - length((c - vec2(0.0, -0.22)) * vec2(1.4, 1.0));
        dBest = max(dBest, notchD);

        blade = smoothstep(blur, -blur, dBest);
        vein *= blade;
        // Slender gently curved maple petiole stem (smooth ends, energy-conserving under DoF blur).
        float stY = clamp((-0.24 - pw.y) / 0.54, 0.0, 1.0);
        float stX = 0.10 * stY * stY * curlSign;
        float stemAtt = 0.022 / (0.022 + blur * 1.1);
        stem = smoothstep(0.020 + blur, max(0.004 - blur * 0.3, 0.0), abs(pw.x - stX))
             * smoothstep(-0.18 + blur, -0.22 - blur, pw.y) * smoothstep(-0.80 - blur, -0.74 + blur * 0.5, pw.y) * stemAtt;
        // Sculpted 3D cupped & curled maple blade (smooth organic leaf trough along midrib + lifted curled tips!).
        float rC = length(c);
        zSurf = 0.26 * sqrt(pw.x * pw.x + 0.06) + 0.22 * rC * rC - 0.26 * pw.y * pw.y + 0.24 * pw.x * pw.y * curlSign;
    } else if (kind < 1.5) {
        // --- KIND 1: SCALLOPED OAK LEAF ---
        float s = (pw.y + 0.78) / 1.64;
        if (s > -0.08 - blur && s < 1.08 + blur) {
            float sc = clamp(s, 0.0, 1.0);
            float baseEnv = 0.58 * pow(sc, 0.65) * pow(1.0 - sc, 0.52) * (0.62 + 0.72 * sin(sc * 3.14159));
            float lobeWave = 0.5 + 0.5 * sin(sc * 22.8 - 1.45);
            float wOak = baseEnv * (0.56 + 0.64 * pow(lobeWave, 0.85)) * smoothstep(0.0, 0.08, sc) * smoothstep(1.0, 0.90, sc);
            float dEdge = abs(pw.x) - wOak;
            blade = smoothstep(blur, -blur, dEdge) * smoothstep(-blur, blur, s) * smoothstep(1.0 + blur, 1.0 - blur, s);
            float midV = exp(-abs(pw.x) * (36.0 + 18.0 * sc)) * smoothstep(0.98, 0.80, sc);
            float ribPh = (sc - 0.28 * abs(pw.x) - 0.05 * pw.x * pw.x) * 3.85;
            float sideV = exp(-abs(fract(ribPh + 0.18) - 0.5) * 19.0) * smoothstep(0.0, 0.08, -dEdge) * smoothstep(0.08, 0.22, sc) * 0.78;
            vein = clamp(max(midV, sideV), 0.0, 1.0) * blade;
        }
        float stY = clamp((-0.76 - pw.y) / 0.26, 0.0, 1.0);
        float stemAtt = 0.024 / (0.024 + blur * 1.1);
        stem = smoothstep(0.024 + blur, max(0.005 - blur * 0.3, 0.0), abs(pw.x - 0.05 * stY * stY * curlSign))
             * smoothstep(-0.70 + blur, -0.76 - blur, pw.y) * smoothstep(-1.02 - blur, -0.96 + blur * 0.5, pw.y) * stemAtt;
        // Sculpted 3D organic curved oak gutter + dramatic longitudinal arch & twist across lobes!
        zSurf = 0.34 * sqrt(pw.x * pw.x + 0.05) - 0.28 * pw.y * pw.y + 0.26 * pw.x * pw.y * curlSign;
    } else {
        // --- KIND 2: FLUTED FAN-SHAPED GINKGO LEAF ---
        vec2 c = pw + vec2(0.0, 0.42);
        float r = length(c);
        float th = atan(c.x, c.y);
        float a = abs(th);
        float outerR = 0.98 + 0.038 * cos(a * 11.0) - 0.25 * exp(-pow2(a / 0.11));
        float dOuter = r - outerR;
        // True Euclidean signed distance to the two straight V-fan margins (razor-sharp all the way to the corners!).
        float dSide = (a - 1.01) * max(r, 0.10);
        float dFan = max(dOuter, max(dSide, 0.03 - r));
        blade = smoothstep(blur, -blur, dFan);
        float fanVeins = (0.5 + 0.5 * cos(th * 46.0)) * smoothstep(0.10, 0.30, r) * smoothstep(outerR, outerR - 0.10, r) * 0.72;
        float mainRibs = exp(-abs(fract(th * 4.5 + 0.5) - 0.5) * 16.0) * smoothstep(0.05, 0.20, r) * 0.48;
        vein = clamp(max(fanVeins, mainRibs), 0.0, 1.0) * blade;
        float stY = clamp((-0.40 - pw.y) / 0.60, 0.0, 1.0);
        float stX = 0.11 * stY * stY * curlSign;
        float stemAtt = 0.020 / (0.020 + blur * 1.1);
        stem = smoothstep(0.018 + blur, max(0.004 - blur * 0.3, 0.0), abs(pw.x - stX))
             * smoothstep(-0.34 + blur, -0.40 - blur, pw.y) * smoothstep(-1.00 - blur, -0.94 + blur * 0.5, pw.y) * stemAtt;
        // Fluted saddle-cupped ginkgo fan catching silky 3D waves of light across both lobes!
        zSurf = 0.30 * (c.x * c.x - 0.55 * c.y * c.y) + 0.055 * cos(th * 6.0) * r;
    }
    return vec4(blade, stem, vein, zSurf);
}

void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / max(ref.y, 1.0), wd = ref.x / max(ref.y, 1.0);
    vec2 q = rp / max(ref.y, 1.0);
    float lightPage = step(0.5, dot(base, vec3(0.3333)));
    // Slow unhurried swinging fall!
    float T = t * max(kp[2], 0.05) * 0.24;
    float wind = kp[3];
    float mistK = clamp(kp[5], 0.0, 1.50);
    float dofK = clamp(kp[4], 0.0, 1.0);
    float leafCount = clamp(kp[0], 0.0, 1.0);
    float leafScale = clamp(kp[1], 0.40, 2.00);

    // --- 1) CLEAN SERENE AUTUMN TWILIGHT AIR (ZERO lamp ON BACKGROUND -> SPOTLESS 4-dots.png!) ---
    vec2 sunP = vec2(wind >= 0.0 ? 0.18 * wd : 0.82 * wd, 0.16);
    float sunGlow = exp(-length(q - sunP) * 1.35) * mistK;
    float hazeN = 0.62 * fbv(q * 1.25 + vec2(-0.010 * T * sign(wind + 0.001), 0.004 * T))
                + 0.38 * vn(q * 2.8 + vec2(3.1, 7.4));
    float airMist = mistK * (0.12 + 0.24 * hazeN) * exp(-q.y * 0.95);

    // Dark mode: deep quiet autumn twilight air (cool-dark velvet ground so golden/crimson leaves glow!).
    // Light mode: crisp airy ivory-white morning paper.
    float sg = mix(0.020 + 0.18 * sunGlow + 0.11 * airMist, 0.006 + 0.014 * hazeN, lightPage);
    float sa = mix(0.42 * sunGlow + 0.26 * airMist, 0.10 * sunGlow, lightPage);
    float sc2 = 0.0;
    float sh = mix(0.08 * sunGlow * sunGlow, 0.0, lightPage);
    float sk = mix(0.46 * (1.0 - clamp(sunGlow * 1.4 + airMist, 0.0, 1.0)), 0.0, lightPage);
    float sl = 0.0; // Strictly zero lamp on wide sky -> zero orange dither bullseyes in 4-dots.png!

    // --- 2) THREE PHOTOGRAPHIC DEPTH LAYERS: FAR MISTY -> MID CRISP HERO -> NEAR SOFT BOKEH! ---
    vec3 lightDir = normalize(vec3(wind >= 0.0 ? -0.62 : 0.62, -0.58, 0.52));
    for (int L = 0; L < 3; L++) {
        float gridN = L == 0 ? 5.2 : (L == 1 ? 2.85 : 1.55);
        float fallSpd = L == 0 ? 0.016 : (L == 1 ? 0.028 : 0.040);
        float windSpd = fallSpd * wind * 0.58;
        vec2 sCoord = vec2(q.x - T * windSpd, q.y - T * fallSpd) * gridN + vec2(11.3, 19.7) * float(L);
        vec2 cell = floor(sCoord), fracP = fract(sCoord);

        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
            vec2 k = vec2(float(i), float(j));
            vec2 id = mod(cell + k, 251.0);
            float h1 = h3(id + 1.3 + 13.0 * float(L));
            float h2 = h3(id + 5.7 + 13.0 * float(L));
            float h3v = h3(id + 9.9 + 13.0 * float(L));
            float h4 = h3(id + 15.1 + 13.0 * float(L));
            // Natural organic breeze density (2-3 unmistakable soft foreground bokeh leaves + crisp mid & far!).
            float occ = L == 0 ? 0.60 : (L == 1 ? 0.64 : 0.46);
            if (h1 > leafCount * occ) continue;

            // Slow, graceful pendulum swinging fall (leaves rock gently back & forth on the air cushion!).
            float freq = 0.44 + 0.30 * h2;
            float ph = T * freq + 40.0 * h1;
            float swingX = 0.25 * sin(ph) + 0.05 * sin(ph * 2.0 + 1.1);
            float swingY = 0.075 * cos(ph * 2.0);
            vec2 ctr = 0.5 + vec2(swingX, swingY) + 0.14 * (vec2(h3v, h4) - 0.5);

            // Distinct scale hierarchy: far small, mid sculptural hero, near big cinematic foreground bokeh!
            float sz = (L == 0 ? 0.20 : (L == 1 ? 0.32 : 0.46)) * leafScale * (0.78 + 0.44 * h3v);
            float roll = 0.56 * cos(ph) + 0.28 * clamp(wind, -1.5, 1.5) + (h4 - 0.5) * 1.15;
            vec2 rel = (fracP - k - ctr) / max(sz, 0.04);
            vec2 d = rot(-roll) * rel;
            float pitchAng = 0.62 * sin(ph * 0.72 + 4.2 * h3v);
            float pitchScale = 0.50 + 0.50 * cos(pitchAng);
            d.y /= pitchScale;
            if (dot(d, d) > 2.35) continue;

            // 3 distinct species evenly represented: Maple (0), Oak (1), Ginkgo (2).
            float kind = floor(fract(h2 * 3.0 + 0.33 * float(L)) * 3.0);
            float pxL = gridN * u / max(sz, 0.04);
            // Cinematic optical DoF: mid sharp, far gently soft in mist, near softly out-of-focus foreground bokeh!
            float dofBlur = L == 2 ? (0.20 * dofK + 0.028) : (L == 0 ? (0.022 * dofK) : 0.0);
            float blur = pxL * 1.10 + dofBlur;

            vec4 lf = autumnLeaf(d, kind, blur, h4);
            float inL = clamp(max(lf.x, lf.y), 0.0, 1.0);
            if (inL <= 0.001) continue;

            // True 3D bent-surface normal -> sculptural highlight rolling across curved lobes + shaded opposite fold!
            float epsL = 0.055;
            float zX = autumnLeaf(d + vec2(epsL, 0.0), kind, blur, h4).w;
            float zY = autumnLeaf(d + vec2(0.0, epsL), kind, blur, h4).w;
            vec3 nLocal = normalize(vec3((lf.w - zX) / epsL, (lf.w - zY) / epsL, 0.56));
            vec2 nXY = rot(roll) * nLocal.xy;
            vec3 n3 = normalize(vec3(nXY.x, nXY.y * pitchScale - nLocal.z * sin(pitchAng) * 0.52, nLocal.z * pitchScale));

            // Strong sculptural 3D light vs shadow roll over the bent surface (like silkribbon!).
            float ndl = dot(n3, lightDir);
            float diff = clamp(ndl * 0.68 + 0.36, 0.06, 1.0);
            float spec = pow(max(dot(n3, normalize(lightDir + vec3(0.0, 0.0, 1.0))), 0.0), 12.0) * 0.36;
            float edgeRim = pow(1.0 - max(abs(n3.z), 0.0), 2.1) * 0.30;
            float mottle = 0.84 + 0.30 * fbv(d * 2.8 + vec2(h1 * 9.0, h3v * 7.0));
            // Crisp dark vascular veins on sharp mid-ground leaves, melting away softly on out-of-focus near bokeh!
            float veinVis = lf.z * (1.0 - 0.88 * smoothstep(0.02, 0.16, dofBlur));
            float isStem = lf.y * (1.0 - lf.x * 0.85);

            // Rich multi-hue autumn botanical harmony (NOT uniform flat peach!):
            // - Ginkgo (kind 2): luminous butter-gold (warmGold ~ 0.95)
            // - Oak (kind 1): warm burnished bronze-russet (warmGold ~ 0.64..0.82)
            // - Maple (kind 0): alternating scarlet-russet & deep wine-amethyst (warmGold ~ 0.16..0.78!)
            float warmGold = kind > 1.5 ? 0.96 : (kind > 0.5 ? mix(0.62, 0.84, h3v) : mix(0.14, 0.82, smoothstep(0.20, 0.80, h3v)));
            float wineTint = kind < 0.5 ? clamp((0.68 - warmGold) * 1.45, 0.0, 0.95) : 0.10;

            // Depth contrast: far veiled in twilight mist, mid rich & crisp, near translucent soft bokeh!
            float depthDim = L == 0 ? 0.52 : (L == 1 ? 1.0 : 0.86);
            float bokehAlpha = L == 2 ? (0.84 - 0.44 * dofK) : (L == 0 ? 0.68 : 0.98);
            float alpha = inL * bokehAlpha;

            // Dark mode: sculptural 3D bent leaf with bright lit crest, deep shadow fold, and crisp dark vascular veins!
            float leafDarkG = clamp(((0.14 + 0.68 * diff + spec + edgeRim) * mottle - 0.28 * veinVis) * depthDim, 0.06, 0.96);
            leafDarkG = mix(leafDarkG, 0.14 * depthDim, isStem);
            // Light mode: crisp botanical pressed/sunlit leaves (golden ginkgo via lamp, deep crimson/russet maple & oak via g+a!).
            float leafLightG = clamp(mix(0.70 - 0.30 * diff, 0.18 + 0.30 * (1.0 - diff), warmGold) * mottle + 0.30 * veinVis, 0.08, 0.88);
            leafLightG = mix(leafLightG, 0.76, isStem);

            sg = mix(sg, mix(leafDarkG, leafLightG, lightPage), alpha);
            sa = mix(sa, mix(clamp(0.42 + 0.58 * (1.0 - warmGold * 0.45), 0.0, 1.0), clamp(0.68 + 0.26 * wineTint, 0.0, 0.95), lightPage), alpha);
            sc2 = mix(sc2, wineTint * 0.82, alpha);
            sl = mix(sl, clamp(warmGold * (0.64 + 0.36 * diff) * (1.0 - 0.70 * isStem) * mix(1.0, 0.92, lightPage), 0.0, 0.96), alpha);
            sh = mix(sh, mix(clamp((0.38 * spec + 0.28 * edgeRim + 0.22 * diff * warmGold) * depthDim * (1.0 - 0.7 * veinVis), 0.0, 0.74),
                             clamp(0.48 * veinVis + 0.32 * isStem + 0.28 * wineTint * (1.0 - diff), 0.0, 0.68), lightPage), alpha);
            sk = mix(sk, mix(clamp(0.62 * (1.0 - diff) + 0.38 * veinVis * depthDim + 0.40 * isStem, 0.0, 0.82),
                             clamp(0.30 * (1.0 - warmGold) + 0.28 * isStem, 0.0, 0.48), lightPage), alpha);
        }
    }

    g = clamp(sg, 0.0, 0.98);
    a = clamp(sa * mix(1.35, 0.6, peak), 0.0, 1.0);
    c2 = clamp(sc2, 0.0, 0.85);
    hot = clamp(sh, 0.0, 0.84);
    ink = clamp(sk, 0.0, 0.88);
    lamp = clamp(sl, 0.0, 0.96);
    wh = 0.92;
}
`;

/* Dandelion: intimate macro portrait of a backlit dandelion clock shedding gossamer
 * parachute seeds — each drawn with a fine stem, small dark achene, and 22 separate
 * smoothly curved silky pappus hairs with clean air between them. */
export const DANDELION_FIELD = `
// One botanical dandelion seed: fine stem, small dark achene, and 22 separate smoothly curved
// silky hairs projected in 3D (smooth quadratic Bezier curves — zero elbow kinks, energy-conserving bokeh!).
vec3 drawDandSeed(vec2 p, float seedId, float pitch, float pxL, float dofBlur) {
    if (length(p - vec2(0.0, 0.06)) > 1.34) return vec3(0.0);
    float pxW = max(pxL * 1.05, 0.0046);
    float blurAtten = 1.0 / (1.0 + dofBlur / max(pxW * 1.35, 0.006));
    float bend = (h3(vec2(seedId, 3.1)) - 0.5) * 0.14;

    // 1) Slender curved beak (stem) from hub (0,0) down to top of achene (+0.70).
    float stT = clamp(p.y / 0.70, 0.0, 1.0);
    float stX = bend * stT * stT;
    float dStem = abs(p.x - stX);
    float inStemY = smoothstep(-pxW - dofBlur, pxW + dofBlur, p.y) * smoothstep(0.72 + pxW + dofBlur, 0.67, p.y);
    float stemR = mix(0.0052, 0.0092, stT) + pxW * 0.85;
    float stem = smoothstep(stemR + dofBlur * 1.3, max(stemR * 0.25 - dofBlur * 0.2, 0.0), dStem) * inStemY * mix(1.0, blurAtten, 0.72);
    float collar = smoothstep(0.024 + pxW + dofBlur, 0.006, length(p)) * mix(1.0, blurAtten, 0.65);

    // 2) Small dark slender achene (seed kernel) at bottom (+0.68..+1.00).
    vec2 ap = p - vec2(bend, 0.84);
    ap = rot(-bend * 1.8) * ap;
    float ay = (ap.y + 0.16) / 0.32;
    float aw = 0.050 * sin(clamp(ay, 0.0, 1.0) * 3.14159) * (1.0 - 0.28 * ay);
    float edgeW = pxW + dofBlur * 1.1;
    float inAchene = smoothstep(aw + edgeW, max(aw - edgeW * 0.6, 0.0), abs(ap.x))
                   * smoothstep(-edgeW, edgeW, ay) * smoothstep(1.0 + edgeW, 1.0 - edgeW, ay) * mix(1.0, blurAtten, 0.45);
    float acheneRim = inAchene * smoothstep(-0.014, 0.036, ap.x) * (1.0 - 0.45 * ay);

    // 3) 22 separate fine silky hairs in a 3D shallow upturned open umbrella (smooth Bezier curves, zero kinks!).
    float hairL = 0.0;
    float cP = cos(pitch), sP = sin(pitch);
    if (p.y < 0.42 && p.y > -1.02 && abs(p.x) < 1.14) {
        for (int i = 0; i < 22; i++) {
            float fi = float(i);
            float hA = h3(vec2(seedId * 13.7 + fi, 1.7));
            float hL = h3(vec2(seedId * 13.7 + fi, 5.9));
            float hC = h3(vec2(seedId * 13.7 + fi, 9.3));
            float phi = (fi + 0.18 + 0.64 * hA) * (6.283185 / 22.0);
            float tier = mod(fi, 2.0);
            // Varied hair lengths (0.60..1.04) and gentle open cup angle.
            float len = mix(0.60, 1.02, hL) * mix(0.90, 1.04, tier);
            float openR = len * mix(0.84, 0.98, tier);
            float liftY = len * mix(0.56, 0.36, tier) + 0.10 * (hC - 0.5);

            float x3 = openR * cos(phi);
            float z3 = openR * sin(phi);
            vec2 tip = vec2(x3, -liftY * cP + z3 * sP);
            // Control point drops slightly lower than chord midpoint -> smooth graceful upward-flaring botanical arc!
            vec2 ctrl = tip * 0.50 + vec2(0.0, (0.14 + 0.06 * hC) * len * cP);

            // Closest point on smooth quadratic Bezier B(s) = 2*(1-s)*s*ctrl + s*s*tip (1 Newton polish step!).
            float tipLen2 = max(dot(tip, tip), 1e-6);
            float s = clamp(dot(p, tip) / tipLen2, 0.0, 1.0);
            vec2 B = (2.0 * (1.0 - s) * ctrl + s * tip) * s;
            vec2 dB = 2.0 * (1.0 - s) * ctrl + 2.0 * s * (tip - ctrl);
            s = clamp(s + dot(p - B, dB) / max(dot(dB, dB), 1e-5), 0.0, 1.0);
            B = (2.0 * (1.0 - s) * ctrl + s * tip) * s;
            float dh = length(p - B);

            // Constant >= 1px width (zero dotted aliasing!) + soft silky alpha fade toward delicate tips.
            float hw = max(pxL * 0.90, 0.0038) + dofBlur * (1.2 + 0.45 * s);
            float core = exp(-pow2(dh / max(hw * 0.66, 0.002))) * blurAtten;
            float sheen = exp(-pow2(dh / max(hw * 1.85, 0.005))) * 0.18 * blurAtten;
            float tipAlpha = smoothstep(0.0, 0.06, s) * mix(1.0, 0.52, smoothstep(0.66, 1.0, s));
            float depthShade = mix(0.45, 1.0, smoothstep(-0.92, 0.82, sin(phi)));
            hairL = max(hairL, (core + sheen) * tipAlpha * depthShade);
        }
    }

    float brightPart = clamp(max(hairL, max(stem * 0.76, collar * 0.86)), 0.0, 1.0);
    return vec3(brightPart, acheneRim, inAchene);
}

void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / max(ref.y, 1.0), wd = ref.x / max(ref.y, 1.0);
    vec2 q = rp / max(ref.y, 1.0);
    float lightPage = step(0.5, dot(base, vec3(0.3333)));
    float T = t * max(kp[3], 0.05) * 0.25;
    float windDir = kp[2] >= 0.0 ? 1.0 : -1.0;
    float windMag = abs(kp[2]);

    // Soft backlit sunlight from upper-right (clean g+a gradient, zero orange bullseye in dither mode).
    vec2 sunPos = vec2(windDir > 0.0 ? 0.86 * wd : 0.14 * wd, 0.16);
    float sunD = length(q - sunPos);
    float sunGlow = kp[4] * (0.46 * exp(-sunD * 1.25) + 0.20 * exp(-sunD * 2.9));
    float airHaze = 0.05 * fbv(q * 1.5 + vec2(-0.008 * T * windDir, 0.004 * T));

    float sg = mix(0.020 + 0.32 * sunGlow + airHaze, 0.008 + 0.02 * airHaze, lightPage);
    float sa = mix(0.70 * sunGlow + 0.16 * airHaze, 0.16 * sunGlow, lightPage);
    float sk = mix(0.40 * (1.0 - clamp(sunGlow * 1.5, 0.0, 1.0)), 0.0, lightPage);
    float sh = mix(0.12 * sunGlow * sunGlow, 0.0, lightPage);
    float sl = 0.0;

    // --- Intimate macro corner composition: lush luminous dandelion clock at lower-left ---
    vec2 headC = vec2(windDir > 0.0 ? 0.16 * wd : 0.84 * wd, 0.72);
    float sway = 0.009 * (0.35 + 0.65 * windMag) * sin(0.52 * T + 0.4) + 0.003 * sin(1.18 * T);
    headC.x += sway * windDir;
    float headR = 0.275 * clamp(kp[1], 0.55, 1.55);

    // 1) Slender graceful curving botanical stem entering from bottom-left.
    if (q.y > headC.y + headR * 0.14) {
        float sy = clamp((q.y - (headC.y + headR * 0.18)) / max(1.04 - headC.y, 0.18), 0.0, 1.0);
        float stemX = headC.x - windDir * (0.044 * sy + 0.018 * sy * sy) - sway * windDir * sy;
        float stemW = mix(0.010, 0.015, sy) * clamp(kp[1], 0.6, 1.4);
        float dx = (q.x - stemX) / stemW;
        float inSt = smoothstep(1.0 + 1.4 * u / stemW, 1.0 - 1.4 * u / stemW, abs(dx));
        if (inSt > 0.001) {
            float cyl = sqrt(max(1.0 - dx * dx, 0.0));
            float rimL = smoothstep(-0.2, 0.9, dx * windDir);
            float stDark = 0.09 + 0.16 * cyl + 0.26 * rimL * (0.4 + 0.6 * kp[4]);
            float stLight = 0.56 - 0.16 * rimL + 0.16 * (1.0 - cyl);
            sg = mix(sg, mix(stDark, stLight, lightPage), inSt);
            sa = mix(sa, mix(0.30 + 0.36 * rimL, 0.30, lightPage), inSt);
            sk = mix(sk, mix(0.56 * (1.0 - rimL), 0.32, lightPage), inSt);
            sh *= 1.0 - inSt;
        }
    }

    // 2) Soft round luminous dandelion clock: cohesive feathery sphere of interlocking silk tufts
    // (softly veiling the dark receptacle core behind front gossamer silk — NOT flat pinwheels on black!).
    vec2 hp = (q - headC) / headR;
    float hr = length(hp);
    if (hr < 1.32) {
        float hAng = atan(hp.y, hp.x);
        vec2 toSun = normalize(sunPos - headC);
        float sunSide = smoothstep(-0.55, 0.85, dot(hp / max(hr, 0.001), toSun));

        // Gentle irregular scalloped thinning ONLY at the outer windward edge where 3-4 seeds just lifted off (NO Pac-Man pie wedge!).
        float notchAng = windDir > 0.0 ? -0.46 : -2.68;
        float dNotch = abs(atan(sin(hAng - notchAng), cos(hAng - notchAng)));
        float scallop = 0.24 + 0.14 * fbv(vec2(hAng * 3.5 + 2.1, hr * 4.0));
        float missingGap = smoothstep(scallop + 0.22, scallop - 0.10, dNotch) * smoothstep(0.50, 0.78, hr);

        // Softly shaded dark knobby receptacle core & delicate slender curved bracts (drawn first, veiled by front fluff).
        float coreR = 0.175 + 0.008 * sin(hAng * 21.0) * sin(hAng * 8.0);
        float inCore = smoothstep(coreR + 3.0 * u / headR, coreR - 3.0 * u / headR, hr);
        float bractMask = 0.0;
        if (hp.y > 0.12 && hp.y < 0.38 && abs(hp.x) < 0.19) {
            for (int b = 0; b < 5; b++) {
                float fb = float(b) - 2.0;
                float bx = fb * 0.030 + 0.038 * fb * pow2(max(hp.y - 0.14, 0.0) * 2.9);
                float bw = 0.013 * smoothstep(0.37, 0.13, hp.y);
                bractMask = max(bractMask, smoothstep(bw + 1.8 * u / headR, bw * 0.2, abs(hp.x - bx)) * step(0.13, hp.y) * step(hp.y, 0.36));
            }
        }
        float coreAndBract = max(inCore, bractMask * 0.78);
        if (coreAndBract > 0.001) {
            float dots = smoothstep(0.45, 0.85, sin(hp.x * 84.0) * sin(hp.y * 84.0));
            float coreDepth = sqrt(max(1.0 - pow2(hr / max(coreR, 0.01)), 0.0));
            float coreDark = 0.06 + 0.14 * coreDepth + 0.12 * dots * inCore;
            float coreLight = 0.48 + 0.22 * (1.0 - coreDepth) - 0.10 * dots * inCore;
            sg = mix(sg, mix(coreDark, coreLight, lightPage), coreAndBract * 0.86);
            sa = mix(sa, mix(0.22, 0.30, lightPage), coreAndBract * 0.86);
            sk = mix(sk, mix(0.68, 0.42, lightPage), coreAndBract * 0.86);
            sh = mix(sh, mix(0.0, 0.24, lightPage), coreAndBract * 0.86);
        }

        // Dense fine radial stems radiating outward from core (intact nearly all around, gently thinned only at the windward edge).
        float stemSpokes = 0.0;
        if (hr > 0.15 && hr < 0.84) {
            float sp1 = fract(hAng * (58.0 / 6.283185));
            float dist1 = min(sp1, 1.0 - sp1) * hr * (6.283185 / 58.0);
            float sw = max(u / headR * 0.90, 0.0034);
            float s1 = exp(-pow2(dist1 / sw)) * smoothstep(0.16, 0.23, hr) * smoothstep(0.82, 0.60, hr);
            float sp2 = fract((hAng + 0.052) * (39.0 / 6.283185));
            float dist2 = min(sp2, 1.0 - sp2) * hr * (6.283185 / 39.0);
            float s2 = exp(-pow2(dist2 / (sw * 1.15))) * smoothstep(0.17, 0.25, hr) * smoothstep(0.72, 0.44, hr) * 0.55;
            stemSpokes = clamp(max(s1, s2), 0.0, 1.0) * (1.0 - 0.62 * missingGap) * (0.42 + 0.58 * smoothstep(0.18, 0.68, hr));
        }

        // Soft spherical backlit gossamer volume (organic wispy cloud edge — NO mechanical radial eyelash comb!).
        float wispAng = fbv(vec2(cos(hAng) * 4.2 + 4.1, sin(hAng) * 4.2 + 7.3));
        float fineFuzz = fbv(hp * 11.0 + vec2(2.3, 5.7));
        float outerR = 0.96 + 0.07 * (wispAng - 0.5) + 0.05 * (fineFuzz - 0.5);
        float shellCloud = (smoothstep(outerR + 0.12, outerR - 0.24, hr) * (0.24 + 0.30 * smoothstep(0.22, 0.80, hr))
                          + exp(-pow2((hr - (outerR - 0.07)) / 0.15)) * (0.28 + 0.24 * sunSide) * (0.65 + 0.35 * fineFuzz))
                          * (1.0 - 0.68 * missingGap);

        // 64 densely overlapping soft pappus tufts across the 3D sphere (feathery crowns naturally form the round silhouette!).
        float tuftGlow = 0.0, tuftFine = 0.0;
        if (hr < 1.24) {
            for (int i = 0; i < 64; i++) {
                float fi = float(i);
                float z3 = 1.0 - 2.0 * (fi + 0.5) / 64.0;
                float rxy = sqrt(max(1.0 - z3 * z3, 0.0));
                float phi = fi * 2.399963 + 0.35;
                float radShell = mix(0.76, 0.86, h3(vec2(fi, 8.3)));
                vec2 tc = vec2(rxy * cos(phi), rxy * sin(phi)) * radShell;
                float tAng = atan(tc.y, tc.x);
                float tNotch = abs(atan(sin(tAng - notchAng), cos(tAng - notchAng)));
                // Omit only 4-5 tufts right on the windward outer edge where seeds just detached!
                if (tNotch < 0.32 && length(tc) > 0.56 && h3(vec2(fi, 11.1)) > 0.22) continue;

                vec2 dt = hp - tc;
                float dl = length(dt);
                float isEdge = smoothstep(0.45, 0.85, length(tc));
                float tRad = (0.19 + 0.045 * h3(vec2(fi, 4.1))) * mix(0.92, 1.14, isEdge);
                if (dl > tRad * 1.28) continue;

                float ta = atan(dt.y, dt.x) + fi * 1.9;
                float nH = 16.0 + 4.0 * floor(h3(vec2(fi, 2.7)) * 2.0);
                float sec = fract(ta * (nH / 6.283185));
                float rayDist = min(sec, 1.0 - sec) * dl * (6.283185 / nH);
                float rw = max(u / headR * 1.05, 0.0048);
                // Delicate gossamer filaments tapering cleanly into soft feathery tips (never harsh stars!).
                float fine = exp(-pow2(rayDist / rw)) * smoothstep(tRad * 1.16, tRad * 0.22, dl) * smoothstep(0.012, 0.055, dl);
                float puff = exp(-dl * dl / (tRad * tRad * 0.42)) * 0.26;
                float pin = exp(-dl * dl / (0.012 * 0.012)) * 0.46;
                float frontW = mix(0.32, 1.0, smoothstep(-0.80, 0.72, z3));
                float outerBoost = 0.58 + 0.42 * isEdge;
                tuftGlow = clamp(tuftGlow + (fine * 0.36 + puff + pin * 0.28) * frontW * outerBoost, 0.0, 1.24);
                tuftFine = max(tuftFine, (fine * 0.76 + pin * 0.56) * frontW * outerBoost);
            }
        }

        float pappusCov = clamp(shellCloud * 0.58 + stemSpokes * 0.54 + tuftGlow * 0.68, 0.0, 0.97);
        if (pappusCov > 0.001) {
            float litSide = 0.76 + 0.24 * sunSide;
            float papDark = clamp((0.54 + 0.36 * tuftFine + 0.26 * shellCloud) * litSide, 0.30, 0.97);
            float papLight = clamp(0.28 + 0.48 * tuftFine + 0.18 * stemSpokes + 0.14 * shellCloud, 0.10, 0.86);
            sg = mix(sg, mix(papDark, papLight, lightPage), pappusCov);
            sa = mix(sa, mix(0.14 + 0.30 * sunSide * kp[4], 0.24 + 0.14 * tuftFine, lightPage), pappusCov);
            sh = mix(sh, mix(clamp(0.48 * tuftFine + 0.40 * shellCloud * sunSide, 0.0, 0.88), clamp(0.28 * tuftFine, 0.0, 0.48), lightPage), pappusCov);
            sk *= 1.0 - pappusCov * 0.92;
        }
    }

    // 3) Four crisp hero seeds actively detaching along a graceful rising arc out of the windward edge!
    for (int d = 0; d < 4; d++) {
        float fd = float(d);
        float cyc = fract(0.017 * T * (0.65 + 0.35 * windMag) + fd * 0.25 + 0.08);
        float fadeIn = smoothstep(0.0, 0.09, cyc) * smoothstep(1.0, 0.82, cyc);
        float distOut = 0.84 + 2.05 * pow(cyc, 0.88);
        float baseAng = (windDir > 0.0 ? -0.48 : -2.66) + (fd - 1.5) * 0.20 + 0.08 * sin(fd * 2.7);
        vec2 liftDir = vec2(cos(baseAng), sin(baseAng));
        vec2 scPos = headC + liftDir * (headR * distOut)
                   + vec2(windDir * 0.18 * cyc * cyc, -0.075 * cyc + 0.022 * sin(T * 0.9 + fd * 2.3)) * (0.45 + 0.55 * windMag);
        float sz = headR * (0.37 + 0.05 * sin(fd * 3.1));
        float tiltAng = mix(baseAng + 1.5708, windDir * (0.30 + 0.18 * sin(T * 0.65 + fd * 2.1)), smoothstep(0.0, 0.48, cyc));
        vec2 lp = rot(-tiltAng) * (q - scPos) / sz;
        vec3 sd = drawDandSeed(lp, 10.0 + fd * 7.3, 0.28 + 0.22 * fract(fd * 0.37 + 0.2), u / sz, 0.0);
        float mask = max(sd.x, sd.z) * fadeIn;
        if (mask > 0.001) {
            float seedDarkG = mix(0.86 * sd.x, 0.18 + 0.36 * sd.y, sd.z);
            float seedLightG = mix(0.76 * sd.x, 0.94, sd.z);
            sg = mix(sg, mix(seedDarkG, seedLightG, lightPage), mask);
            sa = mix(sa, mix(0.14 + 0.32 * sunGlow + 0.34 * sd.z, 0.28, lightPage), mask);
            sh = mix(sh, mix(0.72 * sd.x * (1.0 - sd.z) + 0.34 * sd.y, 0.54 * sd.x + 0.80 * sd.z, lightPage), mask);
            sk = mix(sk, mix(0.72 * sd.z, 0.66 * sd.z, lightPage), mask);
            sl = max(sl, 0.28 * sd.z * fadeIn * mix(1.0, 0.35, lightPage));
        }
    }

    // 4) Curated organic drifting seeds well-balanced across the whole page (including right sunlit half).
    int nSeeds = int(clamp(floor(2.0 + kp[0] * 8.0), 2.0, 7.0));
    for (int i = 0; i < 7; i++) {
        if (i >= nSeeds) break;
        float fi = float(i);
        float h1 = h3(vec2(fi, 2.7)), h2 = h3(vec2(fi, 7.3)), h3v = h3(vec2(fi, 13.9));
        float depth = fi < 1.5 ? 0.24 : (fi < 5.5 ? mix(0.56, 0.80, h1) : 1.0);
        float spd = mix(0.013, 0.036, depth) * (0.35 + 0.65 * windMag);
        float spanX = wd + 0.46;
        float pxPos = fract(fi * 0.3713 + 0.34 + 0.14 * h1 + windDir * T * spd / spanX) * spanX - 0.23;
        float pyBase = mix(0.16, 0.82, fract(fi * 0.6180 + 0.19 * h2));
        float pyPos = fract(pyBase - T * (0.004 + 0.005 * h3v) + 0.042 * sin(T * (0.42 + 0.25 * h1) + fi * 4.1)) * 1.12 - 0.06;
        vec2 scPos = vec2(pxPos, pyPos);

        if (length(scPos - headC) < headR * 1.12 && depth < 0.90) continue;

        float sz = mix(0.064, 0.172, depth) * clamp(kp[1], 0.55, 1.55) * (0.84 + 0.32 * h3v);
        // Wide organic tilt variation: some nearly upright, some banking 40 deg on a gentle gust!
        float baseTilt = (h2 - 0.35) * 0.85 * windDir;
        float swing = baseTilt + 0.24 * sin(T * (0.45 + 0.35 * h1) + fi * 5.3);
        vec2 lp = rot(-swing) * (q - scPos) / sz;
        float dofBlur = depth > 0.88 ? (0.024 * kp[5]) : (depth < 0.30 ? 0.006 * kp[5] : 0.0);
        float pitch = mix(0.18, 0.56, h3v) + 0.10 * sin(T * 0.35 + fi * 2.4);

        vec3 sd = drawDandSeed(lp, 50.0 + fi * 11.3, pitch, u / sz, dofBlur);
        float depthAlpha = mix(0.54, 1.0, depth);
        float mask = max(sd.x, sd.z) * depthAlpha;
        if (mask > 0.001) {
            float localSun = exp(-length(scPos - sunPos) * 1.4) * kp[4];
            float seedDarkG = mix((0.78 + 0.18 * localSun) * sd.x, 0.16 + 0.38 * sd.y, sd.z);
            float seedLightG = mix(0.75 * sd.x, 0.94, sd.z);
            sg = mix(sg, mix(seedDarkG, seedLightG, lightPage), mask);
            sa = mix(sa, mix(0.12 + 0.34 * localSun + 0.30 * sd.z, 0.28, lightPage), mask);
            sh = mix(sh, mix((0.68 + 0.18 * localSun) * sd.x * (1.0 - sd.z) + 0.34 * sd.y, 0.54 * sd.x + 0.80 * sd.z, lightPage), mask);
            sk = mix(sk, mix(0.74 * sd.z, 0.68 * sd.z, lightPage), mask);
            sl = max(sl, 0.26 * sd.z * depthAlpha * mix(1.0, 0.35, lightPage));
        }
    }

    g = clamp(sg, 0.0, 0.97);
    a = clamp(sa * mix(1.35, 0.6, peak), 0.0, 1.0);
    hot = clamp(sh, 0.0, 0.90);
    ink = clamp(sk, 0.0, 0.92);
    lamp = clamp(sl, 0.0, 0.50);
    wh = 0.94;
}
`;
