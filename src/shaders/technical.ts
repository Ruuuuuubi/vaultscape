/* Wire rope. Each outer strand is a helix round the rope axis, and each
 * wire a helix round its strand, the other way (regular lay), so the wires
 * run almost parallel to the rope. */
export const ROPE_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q = rot(-radians(kp[1])) * ((rp - ref * vec2(0.5, kp[6])) / unit());
    float D = kp[0], R = 0.5 * D, n = kp[2], N = kp[3], LAY = kp[4], M = kp[5];
    float yy = q.y / D + 0.5 * n, id = floor(yy), v = (fract(yy) - 0.5) * 2.05;
    g = 0.0; a = 0.0;
    if (id < 0.0 || id >= n) {                       // beside the ropes: a soft shadow
        float out_ = id < 0.0 ? -yy : yy - n;
        ink = 0.45 * exp(-out_ * 3.5);
        return;
    }
    float s = q.x / R + 0.05 * t / R + 7.0 * hash(vec2(id, 4.0));
    float sn = sin(3.14159 / N), r = sn / (1.0 + sn), c = 1.0 - r, best = -9.0, d = 0.0;
    for (int k = 0; k < 9; k++) {
        if (float(k) >= N) break;
        float ph = 6.28318 * float(k) / N + 3.14159 * s / LAY;
        float dd = (v - c * sin(ph)) / (r * 1.10);
        if (abs(dd) < 1.0) {
            float z = c * cos(ph) + r * sqrt(1.0 - dd * dd);
            if (z > best) { best = z; d = dd; }
        }
    }
    if (best < -1.0) { ink = 0.9; return; }
    float al = asin(clamp(d, -1.0, 1.0)), wpx = r * R * unit() * 6.28318 / M;
    float w = 2.0 * fract(M / 6.28318 * (al + c / r * 3.14159 / LAY * s)) - 1.0, wf = smoothstep(1.8, 5.0, wpx);
    float ny = clamp(0.35 * v + 0.55 * d + 0.50 * w * wf, -0.98, 0.98), nz = sqrt(1.0 - ny * ny);
    float lam = clamp(-0.62 * ny + 0.78 * nz, 0.0, 1.0);
    float ao = mix(0.15, 1.0, smoothstep(-0.1, 0.95, best)) * (1.0 - 0.75 * pow(abs(d), 5.0)) * (1.0 - 0.55 * wf * pow(abs(w), 5.0));
    ao *= smoothstep(1.02, 0.80, abs(v));
    float wear = 0.75 + 0.5 * noise(vec2(s * 1.7 + 9.0 * id, v * 3.0));
    float lit = lam * ao * wear;
    g = 0.95 * lit * lit + 0.05;
    a = smoothstep(peak - 0.35, peak + 0.40, lit);
    hot = 0.85 * smoothstep(0.93, 1.0, lam) * ao * wear * smoothstep(0.45, 0.95, best);
    ink = 0.85 * (1.0 - smoothstep(0.05, 0.42, lit));
}
`;

/* Planetary gears: a sun gear with 24 teeth, planets with 18 and a fixed
 * ring with 60. The angles come from the condition that a tooth meets a
 * gap at each contact, so the teeth mesh at all times and the carrier
 * turns at 24/84 of the speed of the sun gear. */
export const GEARS_FIELD = `
float tooth(float ph) { return clamp(1.45 * cos(ph), -1.0, 1.0); }
// Distance to the tooth line in canvas pixels, negative inside.
float gear(vec2 q, float Z, float th0, float R, float h, float pxs) {
    float r = length(q), ph = Z * (atan(q.y, q.x) - th0), c = 1.45 * cos(ph);
    float sl = abs(c) < 1.0 ? h * 1.45 * Z * sin(ph) / max(r, 0.02) : 0.0;
    return (r - R - h * tooth(ph)) / sqrt(1.0 + sl * sl) * pxs;
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q = obj(rp, kp[0], kp[1], 0.0) / kp[2];
    float pxs = kp[2] * unit(), w = lw(), h = 0.030, l = 0.0, fill = 0.0, ac = 0.0, thin = 0.0;
    float r = length(q), ths = 0.22 * t, ph0 = (3.14159 + 24.0 * ths) / 84.0;
    float N = kp[3] > 4.5 ? 6.0 : kp[3];
    // Sun gear, with a key way in the bore.
    float ds = gear(q, 24.0, ths, 0.40, h * 0.94, pxs);
    vec2 qs = rot(-ths) * q;
    float bore = min((r - 0.13) * pxs, 1e4), key = max(abs(qs.x) - 0.035, abs(qs.y - 0.13) - 0.035) * pxs;
    float hole = min(bore, key);
    l = max(ln(ds, w), ln(hole, w));
    fill = max(fill, step(ds, 0.0) * step(0.0, hole));
    ac = max(ac, fill);
    thin = max(thin, ln((r - 0.30) * pxs, 0.5 * w) * 0.6);
    // Ring gear: material outside the tooth line.
    float dr = gear(q, 60.0, 0.0, 1.0, h, pxs), ro = (r - 1.17) * pxs;
    l = max(l, max(ln(dr, w), ln(ro, w)));
    fill = max(fill, 0.55 * step(0.0, dr) * step(ro, 0.0));
    float ba = mod(atan(q.y, q.x) + 0.2618, 0.5236) - 0.2618;
    vec2 bq = r * vec2(cos(ba), sin(ba)) - vec2(1.10, 0.0);
    l = max(l, ln((length(bq) - 0.022) * pxs, w));
    // Planets and the carrier.
    for (int j = 0; j < 6; j++) {
        if (float(j) >= N) break;
        float f = ph0 + 6.28319 * float(j) / N, thp = f + 3.14159 + (24.0 * (f - ths) - 3.14159) / 18.0;
        vec2 d = q - 0.70 * vec2(cos(f), sin(f));
        float rd = length(d), dp = gear(d, 18.0, thp, 0.30, h * 0.94, pxs), bp = (rd - 0.085) * pxs;
        l = max(l, max(ln(dp, w), ln(bp, w)));
        fill = max(fill, 0.75 * step(dp, 0.0) * step(0.0, bp));
        thin = max(thin, ln((rd - 0.215) * pxs, 0.5 * w) * 0.6);
        // Six light holes that show how the planet turns.
        vec2 dl = rot(-thp) * d;
        float ang = mod(atan(dl.y, dl.x) + 0.5236, 1.0472) - 0.5236;
        thin = max(thin, ln((length(rd * vec2(cos(ang), sin(ang)) - vec2(0.150, 0.0)) - 0.034) * pxs, 0.7 * w));
        // Centre line from the middle through the planet: long, short, long.
        vec2 ax = vec2(cos(f), sin(f));
        float al = dot(q, ax), off = abs(dot(q, vec2(-ax.y, ax.x))) * pxs, das = fract(al * 9.0);
        thin = max(thin, kp[4] * 0.8 * ln(off, 0.5 * w) * step(0.0, al) * step(al, 1.30) * step(min(abs(das - 0.35) - 0.30, abs(das - 0.825) - 0.06), 0.0));
    }
    // The pitch circles, thin.
    thin = max(thin, kp[4] * 0.55 * max(ln((r - 0.40) * pxs, 0.4 * w), max(ln((r - 1.0) * pxs, 0.4 * w), ln((r - 0.70) * pxs, 0.4 * w))));
    float sheet = kp[4] * 0.10 * max(contour(q.x * 6.0, 6.0 / pxs), contour(q.y * 6.0, 6.0 / pxs)) * (1.0 - step(0.01, fill));
    g = 0.03 + 0.95 * l + 0.55 * thin * (1.0 - l) + 0.30 * kp[5] * fill + sheet;
    a = max(ac * max(l, 0.55 * kp[5]) * step(peak, 0.94), max(l, thin) * smoothstep(peak - 0.05, peak + 0.4, 1.0 - 0.75 * r));
    hot = 0.25 * l * ac;
}
`;

/* Stress round a hole: the Kirsch solution for a wide plate in tension, so
 * the pattern is the real one (peak 3 times the load, at the sides of the
 * hole). Fringes show the shear, as in a photoelastic test. */
export const STRESS_FIELD = `
vec2 kirsch(vec2 q, float lam) {                     // von Mises, principal difference
    float i2 = 1.0 / max(dot(q, q), 1.0), i4 = i2 * i2, th = atan(q.y, q.x), c = cos(2.0 * th), s = sin(2.0 * th);
    float P = 0.5 * (1.0 + lam), D = 0.5 * (1.0 - lam);
    float sr = P * (1.0 - i2) + D * (1.0 - 4.0 * i2 + 3.0 * i4) * c;
    float st = P * (1.0 + i2) - D * (1.0 + 3.0 * i4) * c;
    float tr = -D * (1.0 + 2.0 * i2 - 3.0 * i4) * s;
    return vec2(sqrt(max(sr * sr - sr * st + st * st + 3.0 * tr * tr, 0.0)), sqrt((sr - st) * (sr - st) + 4.0 * tr * tr));
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / (kp[2] * unit()), load = 0.88 + 0.12 * sin(0.35 * t);
    vec2 q = obj(rp, kp[0], kp[1], kp[3]) / kp[2];
    float r = length(q);
    vec2 S = kirsch(q, kp[4]) * load, Sx = kirsch(q + vec2(u, 0.0), kp[4]) * load, Sy = kirsch(q + vec2(0.0, u), kp[4]) * load;
    float out_ = smoothstep(1.0 - u, 1.0 + u, r), top = 3.0 - kp[4], n = S.x / top;
    float N = kp[5], gl = length(vec2(Sx.x, Sy.x) - S.x);
    float line = N > 0.5 ? contour(S.x * N, max(gl * N, 0.02)) * smoothstep(0.75, 0.30, gl * N) * smoothstep(0.003, 0.018, gl * N) : 0.0;
    float gf = length(vec2(Sx.y, Sy.y) - S.y) * 5.0;
    float fr = pow(sin(3.14159 * S.y * 5.0), 2.0) * smoothstep(0.7, 0.2, gf);
    float bn = N > 0.5 ? mix(n, (floor(S.x * N) + 0.5) / N / top, 0.75) : n, far = load * sqrt(max(1.0 - kp[4] + kp[4] * kp[4], 0.0)) / top;
    float shade = pow(clamp((bn - far * 0.92) / (1.0 - far * 0.92), 0.0, 1.0), 0.45), low = smoothstep(far * 0.95, 0.0, bn) * kp[6];
    g = (0.95 * shade * kp[6] + 0.62 * line * (0.45 + 0.55 * smoothstep(0.1, 0.6, n)) + 0.55 * fr * kp[7] * (0.35 + 0.65 * smoothstep(0.05, 0.5, n))) * out_;
    float rim = ln((r - 1.0) / u, 1.5 * lw());
    g = max(g, 0.65 * rim);
    a = smoothstep(peak - 0.30, peak + 0.25, shade * 0.9 + 0.15 * line + fr * kp[7] * (0.30 + n)) * out_;
    hot = (smoothstep(0.62, 1.0, n) + 0.25 * line * smoothstep(0.4, 0.8, n)) * out_;
    ink = max(max(1.0 - out_, 0.80 * low * (1.0 - 0.8 * line) * out_), 0.75 * kp[7] * (1.0 - fr) * smoothstep(0.7, 0.2, gf) * (1.0 - 0.8 * shade) * out_);
}
`;

/* Magnetic field: field lines between north and south poles, and lines of
 * equal potential across them. */
export const MAGNET_FIELD = `
vec2 pole(int i) {
    float f = float(i), w = 0.5 * ref.x / unit(), h = 0.5 * ref.y / unit(), T = 0.05 * t * kp[4];
    return vec2(w * 0.68 * sin(2.399 * f + 0.8 + T * (1.0 + 0.17 * f)), h * 0.62 * cos(1.93 * f + 0.5 - T * (0.8 + 0.21 * f)));
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float un = unit(), psi = 0.0, pot = 0.0, near_ = 9.0, sN = 0.0, sS = 0.0, dot_ = 0.0;
    vec2 q = (rp - 0.5 * ref) / un, gr = vec2(0.0);
    for (int i = 0; i < 6; i++) {
        if (float(i) >= kp[0]) break;
        float s = mod(float(i), 2.0) < 0.5 ? 1.0 : -1.0;
        vec2 d = q - pole(i);
        float r2 = dot(d, d) + 1e-6;
        psi += s * atan(d.y, d.x) / 6.28318;
        gr += s * vec2(-d.y, d.x) / r2 / 6.28318;
        pot += s * 0.5 * log(r2);
        float r = sqrt(r2), gl = exp(-r * 9.0);
        if (s > 0.0) sN += gl; else sS += gl;
        dot_ = max(dot_, 1.0 - smoothstep(0.016, 0.016 + 1.5 / un, r));
    }
    float N = kp[1], gp = length(gr) / un * N;
    float l = contour(psi * N, gp) * (1.0 - smoothstep(0.22, 0.5, gp));
    float M = kp[1] * 0.16, gq = length(gr) * 6.28318 / un * M;
    float eq = contour(pot * M, gq) * (1.0 - smoothstep(0.22, 0.5, gq)) * kp[2];
    float str = smoothstep(0.0, 2.2, length(gr));
    // Filings: short grains that lie along the lines.
    float fil = smoothstep(0.55, 0.85, noise(vec2(psi * N * 6.0, pot * 9.0))) * kp[3] * (1.0 - smoothstep(0.03, 0.12, gp));
    g = 0.03 + l * (0.40 + 0.60 * str) + 0.35 * eq + 0.40 * fil * (0.4 + str) + 0.22 * (sN + sS) + dot_;
    float share = 1.0 - peak;
    a = clamp(max(dot_ * step(sS, sN), sN * (0.4 + 1.2 * share) * max(l, 0.35)), 0.0, 1.0);
    c2 = clamp(max(dot_ * step(sN, sS), sS * (0.4 + 1.2 * share) * max(l, 0.35)), 0.0, 1.0);
    ownC = 1.0;
    hot = 0.5 * dot_;
}
`;

/* Vibration plate: sand on a square plate that vibrates (Chladni). The
 * sand collects where the plate stands still. Two mode shapes fade into
 * each other. */
export const PLATE_FIELD = `
float mode_(vec2 q, float n, float m) {
    return cos(n * q.x) * cos(m * q.y) - cos(m * q.x) * cos(n * q.y);
}
// The two wave numbers of step k. Step 0 is what the sliders say.
vec2 step_(float k) {
    if (k < 0.5) return vec2(kp[0], kp[1]);
    float n = 1.0 + floor(7.0 * hash(vec2(k, 3.0)));
    return vec2(n, n + 1.0 + floor((4.0 + n) * hash(vec2(k, 8.0))));
}
float STEP = 0.0, MIXV = 0.0;
float plate(vec2 q) {
    vec2 A = step_(STEP);
    float f = mode_(q, A.x, A.y);
    if (MIXV <= 0.0) return f;
    vec2 B = step_(STEP + 1.0);
    return mix(f, mode_(q, B.x, B.y), MIXV);
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float shake = 0.0;
    if (kp[4] > 0.5) {                               // seconds between two frequencies
        float T = t / kp[4], w = min(kp[6] / kp[4], 0.9), x = clamp((fract(T) - 1.0 + w) / w, 0.0, 1.0);
        STEP = mod(floor(T), 200.0); MIXV = x * x * (3.0 - 2.0 * x); shake = sin(3.14159 * x);
    }
    float un = unit() * kp[5], e = 3.14159 / un;
    vec2 q = (rp - 0.5 * ref) * e + 1.5708;
    float f = plate(q), fx = plate(q + vec2(e, 0.0)) - f, fy = plate(q + vec2(0.0, e)) - f;
    float sl = length(vec2(fx, fy)) / e, d = abs(f) / max(sl, 0.35 * step_(STEP).x);   // about the distance to the line
    float W = (0.020 + 0.085 * kp[2]) * (1.0 + 1.6 * shake), dens_ = exp(-d * d / (W * W)) * (1.0 - 0.45 * shake) + 0.07 * shake;   // the sand jumps while the note changes
    float cs = max(1.0, floor(ref.y / 620.0)), gr = h3(floor(rp / cs) + 0.5);
    float sand = mix(dens_, step(gr, dens_ * 0.90) * (0.65 + 0.35 * h3(floor(rp / cs) + 9.0)), kp[3]);
    float stray = step(0.994, gr) * 0.4 * kp[3];
    g = 0.04 + 0.13 * smoothstep(0.2, 1.9, abs(f)) + 0.95 * sand + stray;
    a = sand * smoothstep(peak - 0.25, peak + 0.25, 0.30 + 0.75 * noise(q * 0.9 + 0.05 * t));
    ink = 0.25 * (1.0 - sand) * (1.0 - smoothstep(0.0, 1.2, abs(f)));
}
`;

/* Vortex street: the wake behind a round bar in a current. Vortices leave
 * it from each side in turn and roll up the dye (von Karman). */
export const VORTEX_FIELD = `
float D_, CLK;
// Unrolls the flow: where the dye at p came from.
vec2 unroll(vec2 p) {
    float sp = 4.3 * D_, b = 0.60 * D_;
    for (int i = 0; i < 14; i++) {
        float k = float(i), n = k + fract(CLK), cx = (n * 0.5 + 0.35) * sp, sg = mod(k - floor(CLK), 2.0) < 0.5 ? 1.0 : -1.0;
        float grow = smoothstep(0.0, 1.6, n), R = D_ * (0.62 + 0.055 * n) * mix(0.5, 1.0, grow);
        vec2 d = p - vec2(cx, sg * b * mix(0.55, 1.0, grow) + 0.02 * D_ * n * sg);
        float r2 = dot(d, d) / (R * R);
        if (r2 > 9.0) continue;
        p = p - d + rot(-sg * kp[3] * 4.6 * grow * exp(-0.9 * r2) / (1.0 + 0.045 * n)) * d;
    }
    return p;
}
// The number of the stream line, in diameters.
float line_(vec2 p) {
    vec2 q = unroll(p);
    float R = 0.5 * D_, r2 = dot(p, p), pot = p.y * (1.0 - R * R / max(r2, R * R));
    return mix(pot, q.y, smoothstep(-0.2 * D_, 1.1 * D_, p.x)) / D_;
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 p = obj(rp, kp[0], kp[1], kp[5]);
    float u = 1.0 / unit(); D_ = kp[2]; CLK = mod(0.16 * t * kp[6], 200.0);
    float s = line_(p), sx = line_(p + vec2(u, 0.0)) - s, sy = line_(p + vec2(0.0, u)) - s, sl = length(vec2(sx, sy));
    float x = p.x / D_, r = length(p) / D_;
    float far_ = smoothstep(27.0, 6.0, x), wake = smoothstep(0.2, 1.4, x);
    // Dye from each side of the bar. The two sides get different light.
    float w = 0.17 + 0.012 * max(x, 0.0);
    float top = exp(-pow((s - 0.40) / w, 2.0)), bot = exp(-pow((s + 0.40) / w, 2.0)), core = exp(-s * s / 0.05);
    float on = smoothstep(-0.55, 0.1, x);
    float tex = 0.72 + 0.45 * noise(vec2(s * 9.0, x * 0.7 - CLK * 1.5));
    float dye = on * far_ * kp[4] * tex;
    top *= dye; bot *= dye; core *= dye * wake;
    float n = kp[7], fr = abs(fract(s * n - 0.5) - 0.5) / max(sl * n, 1e-4), vis_ = smoothstep(0.55, 0.18, sl * n);
    float L = n > 0.0 ? (1.0 - smoothstep(0.35, 1.25, fr / lw())) * vis_ * mix(0.40, 1.0, smoothstep(4.0, 0.3, abs(s))) : 0.0;
    g = 0.04 + 0.62 * top + 0.50 * bot + 0.30 * core + mix(0.95, 0.55, min(kp[4] * 2.0, 1.0)) * L * (1.0 - 0.6 * dye);
    a = smoothstep(peak - 0.55, peak + 0.25, top + 0.10 * L) + 0.25 * bot;
    hot = 0.35 * bot * bot + 0.20 * top * top;
    ink = 0.35 * wake * far_ * (1.0 - clamp(top + bot + core, 0.0, 1.0)) * smoothstep(1.6, 0.4, abs(s));
    // The bar, as a turned steel section.
    float bar = smoothstep(0.5 + 0.8 * u / D_, 0.5 - 0.8 * u / D_, r), ed = smoothstep(0.5 - 3.0 * u / D_, 0.5 - 1.0 * u / D_, r);
    float bl = 0.15 + 0.25 * pow(clamp(0.5 + 0.5 * dot(p / max(length(p), 1e-4), vec2(-0.6, 0.8)), 0.0, 1.0), 2.0) * r * 2.0 + 0.45 * ed;
    g = mix(g, bl, bar); a = mix(a, 0.15 + 0.6 * ed, bar); hot *= 1.0 - bar; ink = mix(ink, 0.45 * (1.0 - ed), bar);
}
`;

/* Buckling plate: a thin, flat plate that is pressed at its ends, in its
 * buckled shape. The real movement is much smaller, the picture shows it
 * enlarged. */
export const BUCKLE_FIELD = `
float LL, NX, NY, AMP;
float wave(vec2 p) { return sin(3.14159 * NX * (p.x / LL + 0.5)) * sin(3.14159 * NY * (0.5 * p.y + 0.5)); }
// The plate lies in x (length LL) and y (-1 to 1). z is up.
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q = obj(rp, kp[0], kp[1], 0.0) / kp[2];
    float u = 1.0 / (unit() * kp[2]), el = radians(kp[3]), az = radians(kp[4]);
    LL = 2.0 * kp[5]; NX = kp[6]; NY = kp[7];
    AMP = 0.30 * kp[8] * (0.70 + 0.30 * sin(0.7 * t * min(kp[9] * 5.0, 1.0)));
    vec3 fw = -vec3(sin(az) * cos(el), -cos(az) * cos(el), sin(el));
    vec3 rt = vec3(cos(az), sin(az), 0.0), upv = cross(rt, fw);
    vec3 ro = rt * q.x + upv * q.y - fw * 40.0;
    // Walk along the ray, from above the highest crest to below the lowest.
    float top = AMP + 0.01, s0 = (top - ro.z) / fw.z, ds = 2.0 * top / -fw.z / 40.0, lo = s0, hi = s0, ok = 0.0, fa = top;
    for (int i = 1; i <= 40; i++) {
        float s = s0 + ds * float(i); vec3 p = ro + fw * s;
        float fb = p.z - AMP * wave(p.xy);
        if (fa * fb <= 0.0) {
            vec2 c = ro.xy + fw.xy * (s - ds * fb / (fb - fa + 1e-6));
            if (abs(c.x) < 0.5 * LL && abs(c.y) < 1.0) { lo = s - ds; hi = s; ok = 1.0; break; }
        }
        fa = fb;
    }
    g = 0.0; a = 0.0;
    if (ok > 0.5) {
        for (int i = 0; i < 8; i++) { float m = 0.5 * (lo + hi); vec3 p = ro + fw * m; if ((p.z - AMP * wave(p.xy)) * fa > 0.0) lo = m; else hi = m; }
        vec3 p = ro + fw * hi;
        float ax = 3.14159 * NX / LL, ay = 1.570795 * NY, X = ax * (p.x + 0.5 * LL), Y = ay * (p.y + 1.0);
        vec3 n = normalize(vec3(-AMP * ax * cos(X) * sin(Y), -AMP * ay * sin(X) * cos(Y), 1.0));
        float under = dot(n, fw) > 0.0 ? 1.0 : 0.0, w = sin(X) * sin(Y) * min(kp[8] * 4.0, 1.0);
        if (under > 0.5) n = -n;
        // The mesh of plate elements. gx, gy: elements per canvas pixel.
        float nc = 14.0, fc = max(-dot(n, fw), 0.10);
        vec2 e = vec2((p.x / LL + 0.5) * floor(nc * 0.5 * LL + 0.5), (0.5 * p.y + 0.5) * nc);
        float k = 0.5 * nc * u, gx = k * mix(1.0, 1.0 / fc, abs(sin(az))), gy = k * mix(1.0, 1.0 / fc, abs(cos(az)));
        vec2 md = abs(fract(e - 0.5) - 0.5);
        float mesh_ = max((1.0 - smoothstep(0.3, 1.2, md.x / gx)) * smoothstep(0.45, 0.12, gx), (1.0 - smoothstep(0.3, 1.2, md.y / gy)) * smoothstep(0.45, 0.12, gy));
        // The outline: the edges stay straight, as on a simple support.
        float rim = max(1.0 - smoothstep(0.8, 2.2, (0.5 * LL - abs(p.x)) * 0.5 * nc / gx), 1.0 - smoothstep(0.8, 2.2, (1.0 - abs(p.y)) * 0.5 * nc / gy));
        vec3 Ld = normalize(vec3(-0.55, 0.45, 0.75)), hv = normalize(Ld - fw);
        float dif = max(dot(n, Ld), 0.0), sp = pow(max(dot(n, hv), 0.0), 26.0);
        g = (0.06 + 0.44 * dif + 0.22 * abs(w)) * (1.0 - 0.5 * under) + 0.20 * mesh_ + 0.22 * sp + 0.35 * rim;
        a = clamp(smoothstep(0.75 * peak - 0.35, 0.75 * peak + 0.45, abs(w)) + 0.20 * mesh_ + 0.3 * rim, 0.0, 1.0);
        hot = 0.28 * sp + 0.40 * smoothstep(0.55, 1.0, w) * dif;
        ink = 0.6 * (1.0 - smoothstep(0.05, 0.35, g));
    } else {
        // A soft shadow on the floor below the plate.
        vec3 f = ro + fw * ((-0.55 - ro.z) / fw.z);
        vec2 o = max(abs(f.xy) - vec2(0.5 * LL, 1.0) + 0.25, 0.0);
        g = 0.02; ink = 0.50 * exp(-6.0 * dot(o, o));
    }
}
`;

/* Flow lines: a river seen from above. The stream bends in slow meanders.
 * The lines stay still. Bright particles move along them with a short tail.
 * The velocity potential gives the distance along each line, so the
 * particles follow the lines exactly. The fastest lines get the accent. */
export const FLOW_FIELD = `
// A slow random field makes the lines come together and spread apart, as
// random waves in the stream.
float bend(float x) { return 0.13 * sin(3.0 * x + 0.6) + 0.04 * sin(6.3 * x + 2.0); }
// Stream function and distance along the stream, in the bent river coordinates.
float psi(vec2 p, out float inside, out float ph) {
    inside = 1e3;
    vec2 q = vec2(p.x, p.y - bend(p.x));
    ph = q.x;
    return q.y + 0.06 * kp[2] * (fbm(vec2(q.x * 1.3, q.y * 2.2) + 0.01 * t) - 0.5);
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 p = rp / ref.y;                     // the river stays where it is
    float zoom = max(dens, 0.2);
    float sx = 1.0 / ref.y;
    float inside, i2, ph, f2;
    float s0 = psi(p, inside, ph), ssx = psi(p + vec2(sx, 0.0), i2, f2), ssy = psi(p + vec2(0.0, sx), i2, f2);
    vec2 gr = vec2(ssx - s0, ssy - s0);
    float N = 90.0 * zoom;                   // lines per unit
    float line = contour(s0 * N, length(gr) * N);
    float speed = length(gr) / sx;           // 1 is the free stream
    float sn = clamp((speed - 0.85) / 0.6, 0.0, 1.0);
    float id = floor(s0 * N + 0.5);
    float bundle = 0.30 + 0.70 * smoothstep(0.25, 0.55, noise(vec2(s0 * 6.0, 2.0)));
    // Particles: a few on each line, each with its own speed.
    float hv = hash(vec2(id, 3.0));
    float f = fract(ph * 7.0 + hash(vec2(id, 8.0)) - t * 0.45 * (0.7 + 0.6 * hv));
    float part = smoothstep(0.70, 0.97, f) * (1.0 - smoothstep(0.97, 1.0, f));
    part *= step(0.35, hash(vec2(id, 5.0))) * kp[0];  // not every line has particles
    float l = line * (0.45 * bundle + 0.9 * part);
    // Patches of different dot density in the water. They drift slowly downstream along the lines.
    float patch = 0.22 * kp[1] * smoothstep(0.40, 0.85, fbm(vec2(ph * 1.6 - t * 0.02, s0 * 3.5)));
    g = 0.04 + patch + 1.1 * l * (0.7 + 0.3 * sn);
    a = line * max(0.5 * bundle * smoothstep(peak - 0.1, peak + 0.1, sn), part * smoothstep(0.85, 0.97, f));
}
`;

/* Pulsar lines: radio pulses of a star, one line per pulse. A line in
 * front hides the lines behind it. */
export const PULSAR_FIELD = `
float pulse(float x, float i) {
    float w = kp[2], e = exp(-pow(abs(x) / w, 3.0)), h = 0.0, T = 0.10 * t;
    h += 0.55 * pow(noise(vec2(x * 5.0 + 9.0 * hash(vec2(i, 1.0)), i * 0.73 + T)), 2.0);
    h += 0.75 * pow(noise(vec2(x * 13.0 + 5.0 * hash(vec2(i, 4.0)), i * 1.31 - T)), 3.0);
    h += 0.16 * kp[3] * noise(vec2(x * 60.0, i * 2.7 + 2.0 * T));
    return h * e + 0.012 * kp[3] * noise(vec2(x * 90.0, i * 3.3 + 3.0 * T));
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float un = unit(), y = rp.y / ref.y, x = (rp.x - kp[4] * ref.x) / un;
    float N = kp[0], sp = 0.76 / N, amp = kp[1] * 0.135, y0 = 0.19;
    float i0 = min(N, ceil((y - y0 + 1.5 * amp) / sp));
    g = 0.0; a = 0.0;
    for (int k = 0; k < 76; k++) {
        float i = i0 - float(k), by = y0 + i * sp;
        if (i < 0.0 || by < y - 0.004) break;
        float h = pulse(x, i), e = 1.0 / un, sl = (pulse(x + e, i) - h) * amp * ref.y;
        float d = (y - (by - amp * h)) * ref.y / sqrt(1.0 + sl * sl);
        float l = ln(d, lw() * 1.15);
        if (l > 0.0) {
            float s = smoothstep(0.02, 0.55, h);
            g = max(g, l * (0.55 + 0.6 * s));
            a = max(a, l * smoothstep(peak * 0.7 - 0.15, peak * 0.7 + 0.15, h * 1.3));
            hot = max(hot, l * 0.6 * smoothstep(0.45, 0.8, h));
        }
        if (d > 0.0) { ink = 0.35 * smoothstep(0.02, 0.3, h) * (1.0 - l); break; }
    }
}
`;

/* Circuit board: tracks in groups that turn at 45 degrees, chips, and light
 * that runs along the tracks. */
export const CIRCUIT_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float n = kp[0], u = n / ref.y; vec2 q = (rp - 0.5 * ref) / ref.y * n + 100.0, id = floor(q), f = fract(q);
    float h = hash(id + 0.5), ND = floor(kp[1] + 0.5), sp = 0.115, best = 9.0, way = 0.0, pad = 9.0, chip = 9.0;
    vec2 e = f - 0.5;
    if (h < kp[2] * 0.30) {   // a chip with pins on four sides
        chip = max(abs(e.x), abs(e.y)) - 0.30;
        for (int i = 0; i < 5; i++) { float o = (float(i) - 0.5 * (ND - 1.0)) * sp; if (float(i) >= ND) break; best = min(best, chip > 0.0 ? min(abs(e.x - o), abs(e.y - o)) : 9.0); }
        way = length(e);
    } else if (h < 0.52) {    // straight on, the other direction ends in pads
        bool fl = hash(id + 7.7) > 0.5; vec2 s = fl ? e.yx : e;
        for (int i = 0; i < 5; i++) {
            if (float(i) >= ND) break; float o = (float(i) - 0.5 * (ND - 1.0)) * sp, end = 0.5 * sp * ND + 0.10 + 0.045 * mod(float(i), 2.0);
            best = min(best, abs(s.y - o)); best = min(best, abs(s.y) > end ? abs(s.x - o) : 9.0); pad = min(pad, length(vec2(s.x - o, abs(s.y) - end)));
        }
        way = s.x;
    } else {                  // two bends
        vec2 s = h > 0.76 ? vec2(1.0 - f.x, f.y) : f; if (s.x + s.y > 1.0) s = 1.0 - s;
        float d = max(max(s.x, s.y), (s.x + s.y) * 0.75);
        for (int i = 0; i < 5; i++) { if (float(i) >= ND) break; best = min(best, abs(d - 0.5 - (float(i) - 0.5 * (ND - 1.0)) * sp)); }
        way = s.x - s.y;
    }
    float w = max(0.017, 0.55 * lw() * u), tr = 1.0 - smoothstep(w, w + u, best), pd = (1.0 - smoothstep(0.036, 0.036 + u, pad)) * smoothstep(0.013 - u, 0.013 + u, pad);
    float slow = fbm(id * 0.21 + 0.02 * t), run = pow(0.5 + 0.5 * sin(1.7 * fbm(q * 0.35) * 9.0 + (q.x + q.y) * 0.9 - 0.9 * t * kp[4]), 10.0), on = kp[3] * run * smoothstep(0.30, 0.62, slow);
    g = 0.04 + 0.04 * slow + 0.30 * max(tr, pd) + on * (0.75 * max(tr, pd) + 0.26 * exp(-best / 0.05)); a = max(tr, pd) * 0.45 + on * clamp(max(tr, pd) + 0.8 * exp(-best / 0.05), 0.0, 1.0); hot = 0.55 * on * on * max(tr, pd); ink = 0.35 * (1.0 - max(tr, pd));
    if (chip < 0.05) {
        float in_ = smoothstep(u, -u, chip), ed = 1.0 - smoothstep(0.0, 1.4 * lw() * u, abs(chip)), dot_ = 1.0 - smoothstep(0.022, 0.022 + u, length(e + vec2(0.215)));
        g = mix(g, 0.10 + 0.05 * (0.5 - e.y), in_) + 0.45 * ed + 0.25 * dot_; a = mix(a, 0.10, in_) + 0.6 * ed + 0.5 * dot_; ink = mix(ink, 0.60, in_) * (1.0 - ed); hot *= 1.0 - in_;
    }
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

/* Radar: rings, a beam that turns, and points that fade after it passes. */
export const RADAR_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q = obj(rp, kp[0], kp[1], 0.0); float R = kp[2], u = 1.0 / unit(), r = length(q), an = atan(q.x, q.y), in_ = smoothstep(R + u, R - u, r);
    float turn = 0.55 * t * kp[4], be = mod(turn - an, 6.28318), beam = exp(-be * 1.25 / kp[5]) * in_, edge = exp(-min(be, 6.28318 - be) * max(r, 0.01) / (1.6 * u)) * in_;
    float rn = max(floor(kp[3] + 0.5), 1.0), rv = r / R * rn, ring = ln((fract(rv - 0.5) - 0.5) * R / rn / u, lw()) * step(r, R + 2.0 * u) * step(0.4, rv);
    float cr = max(ln(q.x / u, lw()), ln(q.y / u, lw())) * in_, dg = degrees(an), ti = (fract(dg / 5.0 - 0.5) - 0.5) * radians(5.0) * r / u, big = step(abs(fract(dg / 30.0 - 0.5) - 0.5) * 30.0, 2.0);
    float tick = ln(ti, lw()) * step(R * mix(1.015, 1.0, big), r) * step(r, R * mix(1.035, 1.055, big));
    g = 0.03 + in_ * (0.06 + 0.44 * beam) + 0.32 * ring + 0.20 * cr + 0.60 * edge + 0.32 * tick; a = in_ * (0.10 + 0.75 * beam) + 0.45 * ring + 0.3 * cr + edge + 0.45 * tick; hot = 0.45 * edge * smoothstep(0.0, 0.5 * R, r); ink = 0.45 * in_ * (1.0 - beam);
    // Land that the beam finds.
    float land = smoothstep(0.52, 0.60, fbm(q / R * 2.1 + 7.0)) * smoothstep(0.25, 0.6, r / R) * in_; g += kp[7] * land * (0.05 + 0.30 * beam) * (0.6 + 0.8 * noise(q / R * 40.0)); a = max(a, kp[7] * land * (0.15 + 0.7 * beam));
    for (int i = 0; i < 14; i++) {
        float f = float(i); if (f >= kp[6]) break;
        float pa = 6.28318 * hash(vec2(f, 3.1)) + 0.02 * t * (hash(vec2(f, 5.0)) - 0.5) * kp[4], pr = R * (0.18 + 0.74 * hash(vec2(f, 8.2))), ag = mod(turn - pa, 6.28318); vec2 d = q - pr * vec2(sin(pa), cos(pa));
        float l = length(d) / R, on = exp(-ag * 0.42), c = exp(-l * l / 0.00030) + 0.45 * exp(-l / 0.030); g += on * c; a = max(a, on * clamp(1.5 * c, 0.0, 1.0)); hot = max(hot, on * 0.7 * exp(-l * l / 0.00006));
    }
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

/* Sound wave: thin lines that swing together. */
export const SOUND_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / ref.y, wd = ref.x / ref.y, x = rp.x / ref.x, X = rp.x / ref.y, y = rp.y / ref.y - kp[0], T = t * 0.5 * kp[4];
    float env = pow(sin(3.14159 * clamp(x, 0.0, 1.0)), 1.3) * (0.45 + 0.75 * fbm(vec2(x * 3.0 - 0.10 * T, 0.15 * T)));
    g = 0.04; a = 0.0;
    float grid = max(ln((fract(X * 10.0) - 0.5) / 10.0 / u, 1.0), ln((fract(y * 10.0) - 0.5) / 10.0 / u, 1.0)); g += 0.09 * grid * kp[5]; a += 0.12 * grid * kp[5];
    for (int i = 0; i < 16; i++) {
        float f = float(i); if (f >= kp[1]) break;
        float s = kp[1] > 1.0 ? f / (kp[1] - 1.0) : 0.0, k = 6.28318 * kp[3], am = kp[2] * 0.27 * env * mix(1.0, -0.55, s);
        float p1 = X * k - 1.9 * T + 1.1 * s, p2 = X * k * 0.37 + 0.9 * T + 2.3 * s, p3 = X * k * 2.3 - 3.1 * T;
        float v = am * (0.62 * sin(p1) + 0.42 * sin(p2) + 0.13 * sin(p3)), dv = am * k * (0.62 * cos(p1) + 0.42 * 0.37 * cos(p2) + 0.13 * 2.3 * cos(p3));
        float d = abs(y - v) / sqrt(1.0 + dv * dv), main_ = 1.0 - s, l = ln(d / u, lw() * mix(0.8, 1.7, main_ * main_)), gl = exp(-d / 0.012) * main_ * main_, br = mix(0.16, 0.95, main_ * main_);
        g += 0.75 * l * br + 0.20 * gl; a = max(a, clamp(l * mix(0.45, 1.0, main_) + 0.8 * gl, 0.0, 1.0)); hot = max(hot, 0.6 * l * smoothstep(0.75, 1.0, main_));
    }
    ink = 0.30 * (1.0 - clamp(2.0 * a, 0.0, 1.0)); a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;
