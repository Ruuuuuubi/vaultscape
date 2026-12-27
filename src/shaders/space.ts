import { NEB_HEAD, NOISE_3D } from "./common";

/* Black hole: each pixel follows a ray of light through the bent space
 * round a black hole that does not spin (Schwarzschild), so the light of
 * the disc behind the hole shows above and below it, and the thin photon
 * ring and the bent stars come out by themselves. Lengths are in
 * Schwarzschild radii. The side of the disc that moves towards the viewer
 * is brighter (Doppler). */
export const HOLE_FIELD = `
const float RIN = 2.5;
float discLight(vec3 c, vec3 v, float r, float rout, out float cover) {
    float edge = smoothstep(RIN, RIN * 1.22, r) * (1.0 - smoothstep(rout * 0.45, rout, r));
    float ph = atan(c.z, c.x), om = 2.6 * pow(r, -1.5), n = 0.0;
    // Two phases that fade into each other: one phase alone winds up into
    // finer and finer rings, because the inner part turns faster.
    for (int j = 0; j < 2; j++) {
        float fr = fract(t / 16.0 + 0.5 * float(j)), an = ph - om * fr * 16.0;
        vec2 dir = vec2(cos(an), sin(an));
        float w = 1.0 - abs(2.0 * fr - 1.0);
        n += w * (0.6 * noise(dir * 1.7 + vec2(r * 4.6, 7.0 * float(j))) + 0.4 * noise(dir * 3.4 + vec2(r * 11.0, 3.0 + 7.0 * float(j))));
    }
    n = smoothstep(0.18, 0.82, n);
    vec3 vt = vec3(-sin(ph), 0.0, cos(ph));
    float beta = 0.60 * sqrt(RIN / r) * kp[6];
    float dop = 1.0 / (1.0 - beta * dot(vt, -normalize(v)));
    cover = edge * (0.45 + 0.50 * n);
    return edge * pow(RIN / r, 1.1) * (0.30 + 1.05 * n) * dop * dop * dop;
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 b = obj(rp, kp[0], kp[1], kp[4]) / kp[2] * 2.6;   // 2.6: the visible radius of the shadow
    float el = radians(kp[3]), rout = kp[5], u = 2.6 / (kp[2] * unit());
    vec3 fw = -vec3(0.0, sin(el), cos(el)), up = vec3(0.0, cos(el), -sin(el));
    float R0 = max(rout + 1.0, 10.0), lb = length(b), I = 0.0, tr = 1.0, dead = 0.0;
    vec2 far = b * (1.0 - 26.0 / max(lb * lb, 30.0));      // weak bending, far from the hole
    if (lb < R0) {
        vec3 pos = vec3(b.x, 0.0, 0.0) + up * b.y - fw * sqrt(R0 * R0 - lb * lb), v = fw;
        vec3 hv = cross(pos, v);
        float h2 = dot(hv, hv);
        for (int i = 0; i < 96; i++) {
            float r = length(pos);
            if (r < 1.02) { dead = 1.0; break; }
            if (r > R0 * 1.01 && dot(pos, v) > 0.0) break;
            float dt = 0.03 + 0.11 * (r - 0.9);
            v += -1.5 * h2 * pos / (r * r * r * r * r) * dt;
            vec3 nx = pos + v * dt;
            if (pos.y * nx.y < 0.0) {
                vec3 c = mix(pos, nx, pos.y / (pos.y - nx.y));
                float rc = length(c.xz);
                if (rc > RIN && rc < rout) {
                    float cov, li = discLight(c, v, rc, rout, cov);
                    I += tr * li;
                    tr *= 1.0 - cov;
                }
            }
            pos = nx;
        }
        v = normalize(v);
        float pv = dot(pos, v), RS = R0 + 13.0;
        vec3 q = pos + v * (sqrt(max(pv * pv - dot(pos, pos) + RS * RS, 0.0)) - pv);   // always to the same sphere, or the steps show as blocks
        far = mix(vec2(q.x, dot(q, up)), far, smoothstep(R0 * 0.75, R0, lb));
    }
    float st = (1.0 - dead) * tr * sky(far * kp[2] / 2.6 + 5.0, u * kp[2] / 2.6, kp[7]);
    float d = 1.0 - exp(-1.25 * I);
    float phot = 0.42 * tr * (1.0 - smoothstep(0.0, 1.3, abs(lb - 2.625) / u));
    d = max(d, phot);
    float halo = 0.16 * exp(-max(lb - 2.6, 0.0) * 0.28) * (1.0 - dead);
    g = d + halo * (1.0 - d) + st;
    a = max(smoothstep(peak - 0.30, peak + 0.30, d), 0.6 * halo);
    hot = smoothstep(0.55, 1.0, d) * 0.95;
    ink = max(dead * tr, 0.45 * smoothstep(9.0, 2.6, lb) * tr * (1.0 - d));
    // Gas behind the hole. It uses the bent position, so the hole bends it.
    if (kp[9] > 0.005) {
        vec2 m = far * 0.085, w1 = vec2(fbm(m + 3.0 + 0.010 * t), fbm(m + 8.2 - 0.008 * t)), w2 = vec2(fbm(m * 1.7 + 2.4 * w1), fbm(m * 1.7 + 2.4 * w1 + 5.0));
        float n = fbm(m * 1.9 + 2.0 * w2 + 1.0), fil = pow(1.0 - abs(2.0 * fbm(m * 4.6 + 3.0 * w2) - 1.0), 5.0);
        float gas = kp[9] * (smoothstep(0.34, 0.80, n) * (0.35 + 0.9 * w2.x) + 0.40 * fil * smoothstep(0.35, 0.65, w1.x)) * exp(-dot(far, far) / 900.0) * (1.0 - dead) * tr;
        float N = 1.0 - exp(-1.25 * gas);
        a = max(a, N * smoothstep(peak - 0.45, peak + 0.30, 0.25 + w2.y + 0.3 * fil) * smoothstep(0.0, 0.25, N));
        g = g + N * (1.0 - g); hot = max(hot, 0.45 * smoothstep(0.55, 0.95, N));
        ink = max(ink * (1.0 - 0.8 * N), 0.55 * kp[9] * smoothstep(0.50, 0.70, fbm(m * 2.3 - 2.0 * w2 + 7.0)) * (1.0 - dead) * tr * (1.0 - d) * (1.0 - N));
    }
    // Two jets along the axis of the disc, as in a quasar.
    if (kp[8] > 0.005) {
        float y = b.y / max(cos(el), 0.2), l = abs(y), wj = 0.16 + 0.085 * l, sw = 0.10 * l * 0.35 * sin(l * 0.55 - 0.9 * t);
        float x = b.x - sw, kn = 0.45 + 1.0 * fbm(vec2(x / wj * 0.8 + 3.0, l * 0.42 - 0.9 * t));
        float J = kp[8] * (exp(-x * x / (wj * wj)) + 0.30 * exp(-abs(x) / (wj * 2.6))) * smoothstep(1.2, 3.0, l) * exp(-l / 13.0) * kn;
        J *= y > 0.0 ? 1.0 - 0.0 * dead : (lb < R0 ? tr * (1.0 - dead) : 1.0);
        float jl = 1.0 - exp(-1.5 * J);
        g = g + jl * (1.0 - g); a = max(a, jl); hot = max(hot, smoothstep(0.35, 0.85, jl)); ink *= 1.0 - jl;
    }
}
`;

/* Galaxy: a spiral disc seen at an angle. The arms are logarithmic
 * spirals, with dark dust on the inner side of each arm. */
export const GALAXY_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q0 = obj(rp, kp[0], kp[1], kp[4]), q = q0 / kp[2];
    float ct = max(cos(radians(kp[3])), 0.12);
    q.y /= ct;
    float r = length(q);
    vec2 w = rot(0.035 * t) * q;             // turns with the disc
    float n = fbm(w * 3.2 + 4.0), n2 = fbm(w * 9.0 + 1.0), th = atan(w.y, w.x);
    float ph = kp[5] * (th - kp[6] * log(r + 0.04)) + 2.6 * (n - 0.5) + 1.3 * (n2 - 0.5);
    float fadeR = 1.0 - smoothstep(0.55, 1.35, r);
    float arm = pow(0.5 + 0.5 * cos(ph), 1.6), thin = pow(0.5 + 0.5 * cos(ph - 0.35), 9.0);
    float lane = pow(0.5 + 0.5 * cos(ph + 0.95), 4.0) * smoothstep(0.30, 0.62, n2 + 0.12);
    // Star clouds: fine in all directions, also when the disc is seen from the side.
    float cl = fbm(w * 17.0 + 3.0), fine = noise(q0 * 210.0) * noise(q0 * 95.0 + 5.0);
    float disc = exp(-r * 2.3) * fadeR;
    float core = 1.5 * exp(-length(vec2(q.x, q.y * mix(1.0, 0.6, 1.0 - ct))) * 12.0) + 0.55 * exp(-r * 4.2);
    float L = disc * (0.28 + 0.35 * n + arm * (0.35 + 1.9 * cl * cl * 1.6) + thin * (0.25 + 1.6 * smoothstep(0.42, 0.72, cl)));
    L += 1.5 * disc * smoothstep(0.42, 0.75, fine) * (0.25 + arm);
    L *= 1.0 - 0.85 * kp[7] * lane * smoothstep(0.05, 0.22, r);
    L += core * (1.0 - 0.45 * kp[7] * lane * smoothstep(0.02, 0.15, r));
    float d = 1.0 - exp(-1.35 * L);
    g = d + sky(q0 + 5.0, 1.0 / unit(), kp[8]) * (1.0 - 0.8 * d);
    a = smoothstep(peak - 0.40, peak + 0.40, 0.25 + 0.75 * arm * (0.5 + cl) + 0.3 * thin - 0.35 * core) * smoothstep(0.02, 0.30, d);
    hot = smoothstep(0.45, 1.5, core) * 0.9 + 0.45 * thin * smoothstep(0.50, 0.75, cl) * disc * 2.0;
    ink = 0.55 * smoothstep(1.3, 0.2, r) * (1.0 - d);
}
`;

/* Ringed planet: a ball with cloud bands, rings with a gap, the shadow of
 * the ball on the rings and the shadow of the rings on the ball. */
export const PLANET_FIELD = `
// How much of the light the rings stop, from the inner edge (0) to the outer edge (1).
float ringD(float r, float fine) {
    float x = (r - 1.24) / (1.09 * max(kp[5], 0.01));
    if (x < 0.0 || x > 1.0 || kp[5] < 0.02) return 0.0;
    float d = 0.16 * smoothstep(0.0, 0.05, x) + 0.74 * smoothstep(0.24, 0.29, x);                // a thin inner ring, then the bright one
    d = mix(d, 0.60, smoothstep(0.700, 0.704, x));                                              // the outer ring
    d *= 0.80 + 0.36 * (vn(vec2(x * 14.0, 3.0)) - 0.5) + fine * (0.44 * (vn(vec2(x * 70.0, 9.0)) - 0.5) + 0.30 * (vn(vec2(x * 190.0, 5.0)) - 0.5));
    d *= 1.0 - 0.97 * smoothstep(0.660, 0.668, x) * smoothstep(0.704, 0.698, x);                 // the wide gap
    d *= 1.0 - 0.75 * smoothstep(0.007, 0.002, abs(x - 0.905));
    return clamp(d, 0.0, 1.0) * smoothstep(1.0, 0.985, x);
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q0 = obj(rp, kp[0], kp[1], 0.0), q = rot(-radians(kp[4])) * q0 / kp[2];
    float u = 1.0 / (kp[2] * unit()), T = radians(max(kp[3], 1.5)), la = radians(kp[6] + kp[4]);
    // The planet is a little flat at the poles.
    vec3 n = vec3(0.0, cos(T), sin(T)), L = normalize(vec3(sin(la), 0.75 * cos(la), 0.72)); vec2 qf = q * vec2(1.0, 1.0 + 0.085 * cos(T));
    float r = length(qf), ball = 1.0 - smoothstep(1.0 - u, 1.0 + u, r), body = 0.0, band = 0.0, z = sqrt(max(1.0 - r * r, 0.0));
    vec3 P = vec3(qf, z);
    if (ball > 0.0) {
        float lat = dot(P, n), lon = atan(P.x, dot(P, vec3(0.0, -sin(T), cos(T)))) + 0.03 * t;
        // Soft belts, each a little different. The wind bends their edges.
        vec2 cs = vec2(cos(lon), sin(lon)) * sqrt(max(1.0 - lat * lat, 0.0));
        float wob = 0.030 * (fbv(cs * 3.2 + vec2(lat * 13.0, 2.0)) - 0.5) + 0.012 * (fbv(cs * 9.0 + lat * 40.0) - 0.5), y = lat + wob * kp[7];
        band = 0.50 * vn(vec2(y * 5.5 + 3.0, 2.0)) + 0.32 * vn(vec2(y * 13.0, 7.0)) + 0.18 * vn(vec2(y * 34.0, 4.0));
        band = smoothstep(0.22, 0.78, band); float mu = dot(P, L), lam = smoothstep(-0.10, 1.0, mu) * (0.55 + 0.45 * max(mu, 0.0));
        float s = -dot(n, P) / dot(n, L), sh = 0.0;                       // the way to the ring plane, towards the light
        if (s > 0.0) sh = ringD(length(P + L * s), 0.4) * smoothstep(0.0, 0.03, s);
        lam *= 1.0 - 0.86 * sh;
        float pole = smoothstep(0.72, 0.98, abs(lat));
        body = 1.10 * lam * mix(0.70, 0.46 + 0.42 * band - 0.14 * pole, kp[7]) * (0.62 + 0.38 * pow(z, 0.45));
        body += 0.10 * pow(1.0 - z, 4.0) * smoothstep(-0.1, 0.6, mu);
    }
    float zr = -q.y * cos(T) / sin(T); vec3 Q = vec3(q, zr); float R = length(Q);
    // Very narrow rings blend together where a pixel covers more than one.
    float pr = u * length(vec2(Q.x, Q.y / max(sin(T) * sin(T), 0.002))) / max(R, 0.01), rd = ringD(R, smoothstep(0.03, 0.006, pr)), along = dot(Q, L), sh2 = 1.0;
    if (along < 0.0) sh2 = mix(0.05, 1.0, smoothstep(0.93, 1.05, length(Q - L * along)));
    float front = max(1.0 - ball, step(z, zr)), rc = clamp(1.08 * rd, 0.0, 0.96) * front, tint = vn(vec2(R * 9.0, 1.0));
    float ringL = (0.30 + 0.52 * rd) * sh2, lit = mix(body * ball, ringL, rc);
    g = lit + (1.0 - ball) * (1.0 - rc) * sky(q0 + 5.0, 1.0 / unit(), kp[8]);
    a = mix(ball * (0.45 + 0.45 * smoothstep(peak - 0.35, peak + 0.35, 1.0 - band)), (0.40 + 0.40 * tint) * sh2, rc);
    hot = 0.42 * smoothstep(0.42, 0.90, lit) * (1.0 - 0.35 * rc); wh = 0.85;
    ink = max(ball * (1.0 - rc) * (1.0 - smoothstep(0.0, 0.22, body)) * 0.85, rc * (1.0 - sh2) * 0.80);
}
`;

/* Total eclipse: the dark moon in front of the sun, with the corona. */
export const ECLIPSE_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q0 = obj(rp, kp[0], kp[1], 0.0), q = q0 / kp[2];
    float r = length(q), u = 1.0 / (kp[2] * unit()), h = max(r - 1.0, 0.0);
    vec2 d = q / max(r, 1e-3);
    vec2 e = rot(-0.35) * d;                 // the axis of the sun
    float S = kp[4], shape = mix(1.0, 0.45 + 1.0 * e.x * e.x, 0.8);
    float r1 = noise(e * S + vec2(0.25 * h - 0.02 * t, 3.0)), r2 = noise(e * S * 2.7 + vec2(9.0, 0.35 * h + 0.03 * t)), r3 = noise(e * S * 7.0 + vec2(0.2 * h, 5.0 - 0.02 * t));
    float ray = 0.25 + 0.95 * r1 * (0.5 + 0.8 * r2) + 0.25 * r3;
    float len = kp[3] * shape * (0.55 + 0.9 * r1);
    float cor = ray * (1.05 * exp(-h / len * 1.15) + 0.70 * exp(-h * 4.0)) + 0.50 * exp(-h * 11.0) + 1.1 * exp(-h * 50.0);
    float moon = 1.0 - smoothstep(1.0 - u, 1.0 + u, r);
    // Prominences: small arcs of gas at the edge.
    float prom = smoothstep(0.62, 0.80, noise(e * 5.0 + 20.0)) * exp(-h * 26.0) * (0.5 + 0.8 * r3);
    // The diamond: the last point of sunlight.
    vec2 dv = q - vec2(sin(radians(kp[6])), cos(radians(kp[6]))) * 1.0;
    float dl = length(dv), dia = kp[5] * (exp(-dl * 9.0) * 1.6 + 0.20 / (1.0 + 60.0 * dl * dl) + 0.7 * exp(-abs(dv.x * 1.0) * 60.0 - abs(dv.y) * 2.6) + 0.7 * exp(-abs(dv.y) * 60.0 - abs(dv.x) * 2.6));
    float I = 1.0 - exp(-1.25 * cor * (1.0 - moon));
    g = I + dia * (1.0 - 0.5 * moon) + sky(q0 + 5.0, 1.0 / unit(), kp[7]) * (1.0 - moon) * (1.0 - I);
    a = max(smoothstep(peak - 0.45, peak + 0.35, 0.9 * I), prom) * (1.0 - moon);
    hot = clamp(smoothstep(0.45, 0.95, I) * (1.0 - moon) * 0.9 + dia, 0.0, 1.0);
    ink = moon * (1.0 - clamp(dia, 0.0, 1.0));
}
`;

/* Gravity grid: a square grid that heavy bodies pull together. */
export const GRID_FIELD = `
vec2 body(int i) {
    float f = float(i), w = ref.x / unit() * 0.5, h = ref.y / unit() * 0.5;
    return vec2(w * 0.72 * sin(0.050 * t * (1.0 + 0.23 * f) + 2.4 * f + 0.9), h * 0.66 * cos(0.043 * t * (1.0 + 0.31 * f) + 1.7 * f + 0.4));
}
float mass(int i) { return i == 0 ? 1.0 : i == 1 ? 0.55 : i == 2 ? 0.35 : 0.22; }
vec2 bent(vec2 q, out float pot) {
    vec2 s = q;
    pot = 0.0;
    for (int i = 0; i < 4; i++) {
        if (float(i) >= kp[2]) break;
        vec2 d = q - body(i);
        float m = mass(i) * kp[1] * 0.075, r2 = dot(d, d) + 0.030 * mass(i);
        s += m * d / r2;
        pot += m / sqrt(r2);
    }
    return s;
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float un = unit(), N = kp[0], pot, x_;
    vec2 q = (rp - 0.5 * ref) / un, e = vec2(1.0 / un, 0.0);
    vec2 s = bent(q, pot), sx = bent(q + e, x_) - s, sy = bent(q + e.yx, x_) - s;
    vec2 gp = vec2(length(vec2(sx.x, sy.x)), length(vec2(sx.y, sy.y))) * N;
    vec2 l = vec2(contour(s.x * N, gp.x), contour(s.y * N, gp.y)) * (1.0 - smoothstep(0.30, 0.60, gp));
    float M = mod(floor(s.x * N + 0.5), 5.0) < 0.5 ? l.x : 0.0, M2 = mod(floor(s.y * N + 0.5), 5.0) < 0.5 ? l.y : 0.0;
    float line = max(max(l.x, l.y) * 0.55, max(M, M2)), deep = smoothstep(0.10, 0.75, pot);
    float ball = 0.0, glow = 0.0, dark = 0.0;
    for (int i = 0; i < 4; i++) {
        if (float(i) >= kp[2]) break;
        vec2 d = q - body(i);
        float R = 0.055 * sqrt(mass(i)) * kp[3], r = length(d);
        float c = 1.0 - smoothstep(R - 1.0 / un, R + 1.0 / un, r);
        ball = max(ball, c * (0.30 + 0.70 * clamp(dot(normalize(vec3(d, sqrt(max(R * R - r * r, 0.0)) + 1e-4)), normalize(vec3(-0.5, -0.6, 0.6))), 0.0, 1.0)));
        dark = max(dark, c);
        glow += exp(-max(r - R, 0.0) * 16.0) * mass(i);
    }
    line *= 1.0 - dark;
    ball *= kp[4];
    g = 0.05 + line * (0.42 + 0.75 * deep) + ball + 0.14 * deep;
    a = max(line * smoothstep(peak * 0.9 - 0.25, peak * 0.9 + 0.25, deep), max(dark, 0.30 * kp[4] * glow * (1.0 - dark)));
    hot = 0.6 * smoothstep(0.75, 1.0, ball);
    ink = max(0.55 * deep * (1.0 - line) * (1.0 - dark), 0.80 * dark * (1.0 - clamp(1.6 * ball, 0.0, 1.0)));
}
`;

/* Star field: three layers of stars that drift, a faint band of the Milky
 * Way, a satellite now and then, and four real constellations with faint
 * lines: Ursa Major (the Big Dipper), Cassiopeia, Orion and Cygnus. Their
 * shapes come from the star positions (right ascension and declination),
 * so the shapes are true, but they are placed apart on the screen, not in
 * their real places. Brightness follows the magnitude: few stars are
 * bright, most are faint. */
export const STARS_FIELD = `
float layer(vec2 rp, float cs, float sp, float seed, float share, out float acc) {
    vec2 q = rp;
    vec2 cell = floor(q / cs);
    acc = 0.0;
    float h = hash(cell + seed);
    if (h < 1.0 - share) return 0.0;
    vec2 pos = (vec2(hash(cell + seed + 7.1), hash(cell + seed + 3.3)) * 0.8 + 0.1) * cs;
    float b = pow(hash(cell + seed + 9.9), 4.0);   // most stars faint, few bright
    float d = length(q - cell * cs - pos);
    float sz = dith > 0.5 ? 1.0 : 1.25;
    float s = 1.0 - smoothstep(0.3 * sz, (0.95 + 1.1 * b) * sz, d);
    s += 0.30 * b * exp(-d / (2.6 * sz));
    acc = b > peak ? s : 0.0;
    return s * (0.34 + 0.76 * b) * (0.8 + 0.2 * sin(t * 1.5 + 30.0 * b));
}
float CPX;                                   // map units per pixel
// A constellation star of magnitude mag: brighter and larger for a lower
// magnitude, with a soft glow for the brightest.
float cstar(vec2 d, float mag, inout float acc) {
    float b = clamp(1.0 - mag / 4.0, 0.15, 1.0);
    float r = length(d) / CPX;
    float sz = (dith > 0.5 ? 1.0 : 1.45) * max(ref.y / 1000.0, 1.0) * (0.85 + 0.18 * min(kp[0], 3.0));
    float core = 1.0 - smoothstep(0.5 * sz, (1.0 + 2.2 * b) * sz, r);
    float glow = b * b * exp(-r / (5.0 * sz)) * 0.5;
    acc = max(acc, b > peak ? core : 0.0);
    return core * (0.7 + 0.6 * b) + glow;
}
float seg(vec2 q, vec2 a0, vec2 a1) {
    vec2 ab = a1 - a0;
    float h = clamp(dot(q - a0, ab) / dot(ab, ab), 0.0, 1.0);
    float d = length(q - a0 - ab * h) / CPX;
    float l = length(ab) / CPX;
    float ends = smoothstep(5.0, 9.0, h * l) * smoothstep(5.0, 9.0, (1.0 - h) * l);
    float lw = max(ref.y / 1000.0, 1.0);
    return (1.0 - smoothstep(0.5 * lw, 1.5 * lw, d)) * ends;
}
// The sky turns round a pole above the top of the pane, as the earth
// turns. At Speed 10 a star near the bottom moves about 3 px
// per second. The pole sits above the centre of the pane. The
// constellations come back after one sector, and the sector is only a
// little wider than the pane can show, so a narrow pane also always has a
// constellation.
const vec2 POLE = vec2(0.7, -1.0);           // the pole of the constellation layout
const float MID = 0.05;                      // the middle angle of the layout
void field(vec2 rp0, vec2 p, float px, out float g, out float a) {
    float ang = 0.004 * t;
    float cA = cos(ang), sA = sin(ang);
    float wd = ref.x / ref.y;
    vec2 ps = vec2(0.5 * wd, -1.0);          // the pole on the screen
    float sect = max(2.0 * atan(0.5 * wd) + 0.18, 0.87);   // 50 degrees or more
    vec2 pp = ps * ref.y;
    // The same turn as the constellations below, so the lines follow the stars.
    vec2 rp = pp + mat2(cA, sA, -sA, cA) * (rp0 - pp);   // the turned sky, in pixels
    float k = 1.0 / max(dens, 0.2);
    float a1, a2, a3;
    float s = layer(rp, 9.0 * k, 0.6, 1.0, 0.20 * kp[2], a1) + layer(rp, 14.0 * k, 1.2, 20.0, 0.24 * kp[2], a2) + layer(rp, 23.0 * k, 2.2, 40.0, 0.30 * kp[2], a3);
    vec2 uv = rp / ref.y;
    float dd = uv.y - (0.15 + 0.45 * uv.x * ref.y / ref.x);
    float band = exp(-dd * dd / 0.02) * (0.3 + 0.7 * fbm(uv * 4.0 + 0.003 * t));
    // Constellations: in screen units (height 1), with the slowest drift.
    CPX = 1.0 / ref.y;
    vec2 dq = rp0 / ref.y - ps;
    float th = atan(dq.x, dq.y) - ang;
    th = mod(th - MID + 0.5 * sect, sect) - 0.5 * sect + MID;
    vec2 q = POLE + length(dq) * vec2(sin(th), cos(th));
    float cs = 0.0, cl = 0.0, ca = 0.0;
    __STARS__
    __SEGS__
    // Satellite: one pass every 250 time units, on a new random path.
    float ts = t / 250.0 + 0.3, id = floor(ts), f = fract(ts);
    rp = rp0;
    vec2 a0 = vec2(-0.1, 0.1 + 0.6 * hash(vec2(id, 1.0))) * ref.y, a9 = vec2(ref.x / ref.y + 0.1, 0.1 + 0.6 * hash(vec2(id, 2.0))) * ref.y;
    vec2 sat = mix(a0, a9, f), dir = normalize(a9 - a0);
    vec2 rel = rp - sat;
    float along = -dot(rel, dir), across = abs(dot(rel, vec2(-dir.y, dir.x)));
    float trail = (along > -1.0 && along < 40.0 && across < 0.8) ? 0.6 * (1.0 - max(along, 0.0) / 40.0) : 0.0;
    g = s * (1.0 - 0.25 * min(kp[0], 1.0)) + 0.35 * kp[1] * band + trail + (1.2 * cs + 0.75 * cl) * kp[0];
    a = max(max(max(a1, a2), a3), max(ca, 0.9 * max(cl, min(cs, 1.0))) * min(kp[0], 1.0));
}
`.replace("__STARS__", `cs = max(cs, cstar(q - vec2(0.5386, 0.1921), 1.8000, ca));
    cs = max(cs, cstar(q - vec2(0.5415, 0.2512), 2.4000, ca));
    cs = max(cs, cstar(q - vec2(0.4608, 0.2808), 2.4000, ca));
    cs = max(cs, cstar(q - vec2(0.4272, 0.2440), 3.3000, ca));
    cs = max(cs, cstar(q - vec2(0.3672, 0.2558), 1.8000, ca));
    cs = max(cs, cstar(q - vec2(0.3207, 0.2671), 2.2000, ca));
    cs = max(cs, cstar(q - vec2(0.2840, 0.3290), 1.9000, ca));
    cs = max(cs, cstar(q - vec2(1.2516, 0.2101), 2.3000, ca));
    cs = max(cs, cstar(q - vec2(1.2086, 0.2388), 2.2000, ca));
    cs = max(cs, cstar(q - vec2(1.1863, 0.1928), 2.4000, ca));
    cs = max(cs, cstar(q - vec2(1.1464, 0.1981), 2.7000, ca));
    cs = max(cs, cstar(q - vec2(1.1071, 0.1603), 3.4000, ca));
    cs = max(cs, cstar(q - vec2(0.9269, 0.6018), 0.5000, ca));
    cs = max(cs, cstar(q - vec2(1.0095, 0.6134), 1.6000, ca));
    cs = max(cs, cstar(q - vec2(0.9664, 0.7046), 1.8000, ca));
    cs = max(cs, cstar(q - vec2(0.9790, 0.6965), 1.7000, ca));
    cs = max(cs, cstar(q - vec2(0.9905, 0.6866), 2.2000, ca));
    cs = max(cs, cstar(q - vec2(0.9471, 0.7896), 2.1000, ca));
    cs = max(cs, cstar(q - vec2(1.0386, 0.7735), 0.1000, ca));
    cs = max(cs, cstar(q - vec2(0.9820, 0.5740), 3.4000, ca));
    cs = max(cs, cstar(q - vec2(0.1591, 0.6256), 1.2500, ca));
    cs = max(cs, cstar(q - vec2(0.2004, 0.6809), 2.2000, ca));
    cs = max(cs, cstar(q - vec2(0.1488, 0.7500), 2.5000, ca));
    cs = max(cs, cstar(q - vec2(0.2805, 0.6273), 2.9000, ca));
    cs = max(cs, cstar(q - vec2(0.3112, 0.8162), 3.1000, ca));`).replace("__SEGS__", `cl = max(cl, seg(q, vec2(0.5386, 0.1921), vec2(0.5415, 0.2512)));
    cl = max(cl, seg(q, vec2(0.5415, 0.2512), vec2(0.4608, 0.2808)));
    cl = max(cl, seg(q, vec2(0.4608, 0.2808), vec2(0.4272, 0.2440)));
    cl = max(cl, seg(q, vec2(0.4272, 0.2440), vec2(0.5386, 0.1921)));
    cl = max(cl, seg(q, vec2(0.4272, 0.2440), vec2(0.3672, 0.2558)));
    cl = max(cl, seg(q, vec2(0.3672, 0.2558), vec2(0.3207, 0.2671)));
    cl = max(cl, seg(q, vec2(0.3207, 0.2671), vec2(0.2840, 0.3290)));
    cl = max(cl, seg(q, vec2(1.2516, 0.2101), vec2(1.2086, 0.2388)));
    cl = max(cl, seg(q, vec2(1.2086, 0.2388), vec2(1.1863, 0.1928)));
    cl = max(cl, seg(q, vec2(1.1863, 0.1928), vec2(1.1464, 0.1981)));
    cl = max(cl, seg(q, vec2(1.1464, 0.1981), vec2(1.1071, 0.1603)));
    cl = max(cl, seg(q, vec2(0.9820, 0.5740), vec2(0.9269, 0.6018)));
    cl = max(cl, seg(q, vec2(0.9820, 0.5740), vec2(1.0095, 0.6134)));
    cl = max(cl, seg(q, vec2(0.9269, 0.6018), vec2(0.9664, 0.7046)));
    cl = max(cl, seg(q, vec2(1.0095, 0.6134), vec2(0.9905, 0.6866)));
    cl = max(cl, seg(q, vec2(0.9664, 0.7046), vec2(0.9790, 0.6965)));
    cl = max(cl, seg(q, vec2(0.9790, 0.6965), vec2(0.9905, 0.6866)));
    cl = max(cl, seg(q, vec2(0.9664, 0.7046), vec2(0.9471, 0.7896)));
    cl = max(cl, seg(q, vec2(0.9905, 0.6866), vec2(1.0386, 0.7735)));
    cl = max(cl, seg(q, vec2(0.1591, 0.6256), vec2(0.2004, 0.6809)));
    cl = max(cl, seg(q, vec2(0.2004, 0.6809), vec2(0.3112, 0.8162)));
    cl = max(cl, seg(q, vec2(0.2805, 0.6273), vec2(0.2004, 0.6809)));
    cl = max(cl, seg(q, vec2(0.2004, 0.6809), vec2(0.1488, 0.7500)));`);

/* The moon: craters and dark seas on a sphere, with the real phases. */
export const MOON_FIELD = `
float h31(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    vec2 e = vec2(0.0, 1.0);
    return mix(mix(mix(h31(i), h31(i + e.yxx), f.x), mix(h31(i + e.xyx), h31(i + e.yyx), f.x), f.y),
               mix(mix(h31(i + e.xxy), h31(i + e.yxy), f.x), mix(h31(i + e.xyy), h31(i + e.yyy), f.x), f.y), f.z);
}
float crat(vec3 P) {
    float h = 0.0, f = 2.6;
    for (int i = 0; i < 6; i++) {
        vec3 q = P * f + 11.3 * float(i) + 40.0, c = floor(q);
        float e = h31(c + 0.5);
        if (e < kp[4] * (i < 2 ? 0.45 : 1.0)) {
            float rd = 0.09 + 0.25 * h31(c + 3.7) * h31(c + 8.1);
            vec3 o = (vec3(h31(c + 1.1), h31(c + 2.2), h31(c + 4.4)) - 0.5) * (0.98 - 2.0 * rd) * 0.6;
            float d = length(fract(q) - 0.5 - o) / rd;
            float bowl = d < 1.0 ? (d * d - 1.0) * 0.44 : 0.0, rim = 0.15 * exp(-pow2((d - 1.0) / (d < 1.0 ? 0.16 : 0.50)));
            vec3 ed = 0.5 - abs(fract(q) - 0.5);           // no hard cut at the edge of a cell
            h += (max(bowl, -0.26) + rim + 0.05 * smoothstep(0.22, 0.0, d) * step(0.22, rd)) * rd / f * smoothstep(0.0, 0.10, min(ed.x, min(ed.y, ed.z)));
        }
        f *= 1.70;
    }
    return h + 0.010 * n3(P * 26.0) + 0.022 * n3(P * 8.0) + 0.0045 * n3(P * 61.0);
}
// The real dark seas, each at its own latitude and longitude. The noise
// bends the edges, or they would be circles.
float maria(vec3 S) {
    vec3 w = vec3(n3(S * 4.0 + 3.0), n3(S * 4.0 + 17.0), n3(S * 4.0 + 31.0)) - 0.5, w2 = vec3(n3(S * 13.0 + 5.0), n3(S * 13.0 + 23.0), n3(S * 13.0 + 41.0)) - 0.5, w3 = vec3(n3(S * 34.0 + 5.0), n3(S * 34.0 + 23.0), 0.5) - 0.5;
    vec3 W = normalize(S + 0.20 * w + 0.11 * w2 + 0.045 * w3);
    float m = 0.0;
    m += 1.00 * exp(-pow2(max(1.0 - dot(W, vec3(-0.245, 0.545, 0.802)), 0.0) * 18.3));
    m += 1.00 * exp(-pow2(max(1.0 - dot(W, vec3(0.275, 0.454, 0.847)), 0.0) * 47.8));
    m += 1.05 * exp(-pow2(max(1.0 - dot(W, vec3(0.494, 0.156, 0.855)), 0.0) * 33.8));
    m += 0.90 * exp(-pow2(max(1.0 - dot(W, vec3(0.616, 0.017, 0.788)), 0.0) * 107.4));
    m += 1.10 * exp(-pow2(max(1.0 - dot(W, vec3(0.820, 0.292, 0.493)), 0.0) * 93.5));
    m += 0.85 * exp(-pow2(max(1.0 - dot(W, vec3(0.775, -0.070, 0.628)), 0.0) * 65.1));
    m += 0.80 * exp(-pow2(max(1.0 - dot(W, vec3(0.768, -0.225, 0.600)), 0.0) * 145.6));
    m += 0.85 * exp(-pow2(max(1.0 - dot(W, vec3(0.554, -0.259, 0.791)), 0.0) * 174.7));
    m += 0.85 * exp(-pow2(max(1.0 - dot(W, vec3(-0.243, -0.342, 0.908)), 0.0) * 58.4));
    m += 1.00 * exp(-pow2(max(1.0 - dot(W, vec3(-0.575, -0.407, 0.710)), 0.0) * 124.7));
    m += 0.85 * exp(-pow2(max(1.0 - dot(W, vec3(-0.385, -0.174, 0.907)), 0.0) * 107.4));
    m += 0.90 * exp(-pow2(max(1.0 - dot(W, vec3(-0.769, 0.375, 0.518)), 0.0) * 36.6));
    m += 0.90 * exp(-pow2(max(1.0 - dot(W, vec3(-0.762, 0.105, 0.639)), 0.0) * 31.2));
    m += 0.80 * exp(-pow2(max(1.0 - dot(W, vec3(-0.646, 0.616, 0.452)), 0.0) * 82.3));
    m += 0.80 * exp(-pow2(max(1.0 - dot(W, vec3(-0.703, -0.105, 0.703)), 0.0) * 82.3));
    m += 0.75 * exp(-pow2(max(1.0 - dot(W, vec3(-0.496, 0.122, 0.860)), 0.0) * 82.3));
    m += 0.85 * exp(-pow2(max(1.0 - dot(W, vec3(0.068, 0.225, 0.972)), 0.0) * 262.1));
    m += 0.60 * exp(-pow2(max(1.0 - dot(W, vec3(0.017, 0.035, 0.999)), 0.0) * 327.6));
    m += 0.70 * exp(-pow2(max(1.0 - dot(W, vec3(-0.256, 0.839, 0.481)), 0.0) * 211.3));
    m += 0.75 * exp(-pow2(max(1.0 - dot(W, vec3(-0.092, 0.848, 0.522)), 0.0) * 211.3));
    m += 0.70 * exp(-pow2(max(1.0 - dot(W, vec3(0.076, 0.839, 0.539)), 0.0) * 211.3));
    m += 0.60 * exp(-pow2(max(1.0 - dot(W, vec3(0.248, 0.809, 0.533)), 0.0) * 262.1));
    m += 0.90 * exp(-pow2(max(1.0 - dot(W, vec3(-0.385, 0.707, 0.593)), 0.0) * 262.1));
    m += 0.22 * (n3(S * 3.2 + 2.0) - 0.5) + 0.16 * (n3(S * 8.0 + 6.0) - 0.5);
    return smoothstep(0.22, 0.92, m) * (0.80 + 0.40 * n3(S * 5.0 + 9.0));
}
// A young crater with bright rays. The noise runs round a circle, so there is no seam.
float rays(vec3 S, vec3 c, float reach, float fine, float seed) {
    vec3 tx = normalize(cross(c, vec3(0.0, 1.0, 0.2))), ty = cross(c, tx);
    float d = acos(clamp(dot(S, c), -1.0, 1.0));
    vec2 e = vec2(dot(S, tx), dot(S, ty)); e /= max(length(e), 0.0001);
    float n = noise(e * fine + seed), n2 = noise(e * fine * 2.7 + seed + 5.0), len = reach * (0.35 + 1.1 * noise(e * fine * 0.6 + seed + 9.0));
    float line = smoothstep(0.38, 1.0, 0.6 * n + 0.4 * n2 + 0.22 * (n3(S * 24.0) - 0.5));
    return line * exp(-d / len) * (0.25 + 1.3 * n3(S * 13.0 + seed)) + 0.55 * exp(-d * d / (reach * reach * 0.030));
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q0 = obj(rp, kp[0], kp[1], kp[6]), q = q0 / kp[2], qs = obj(rp, kp[0], kp[1], 0.0) / kp[2];
    float u = 1.0 / (kp[2] * unit()), r = length(q), ball = 1.0 - smoothstep(1.0 - u, 1.0 + u, r);
    float th = 6.28318 * (kp[3] - 0.5), warm = kp[9];
    vec3 L = vec3(-sin(th), 0.0, cos(th));
    float full = 0.5 + 0.5 * cos(th), flat_ = pow(full, 6.0), out_ = max(r - 1.0, 0.0);
    float halo = kp[7] * full * (0.55 * exp(-out_ * 7.0) + 0.45 * exp(-out_ * 1.7)) * (1.0 - ball);
    // Thin bands of cloud, for a moon that stands low.
    float band = warm > 0.0 ? warm * smoothstep(0.42, 0.78, fbm(vec2(qs.x * 0.75 + 0.012 * t, qs.y * 4.6 + 3.0))) * smoothstep(0.9, -0.7, qs.y) : 0.0;
    g = (1.0 - ball) * sky(q0 + 5.0, 1.0 / unit(), kp[8]) * (1.0 - halo) * (1.0 - band) + 0.42 * halo * (1.0 + 0.5 * band);
    a = halo * 0.9; ink = 0.0; wh = mix(0.93, 0.34, warm);
    if (ball > 0.0) {
        vec3 P = vec3(q, sqrt(max(1.0 - r * r, 0.0)));
        float lon = 0.10 * sin(0.06 * t), cl = cos(lon), sl = sin(lon);
        vec3 S = vec3(cl * P.x + sl * P.z, P.y, -sl * P.x + cl * P.z);
        vec3 ex = normalize(vec3(P.z + 0.001, 0.0, -P.x)), ey = cross(P, ex);
        vec3 Ex = vec3(cl * ex.x + sl * ex.z, ex.y, -sl * ex.x + cl * ex.z), Ey = vec3(cl * ey.x + sl * ey.z, ey.y, -sl * ey.x + cl * ey.z);
        float e = max(0.006, 1.2 * u), h0 = crat(S), hx = crat(S + Ex * e), hy = crat(S + Ey * e);
        // With the sun behind the viewer the craters have no shadows: only light and dark ground.
        // Near the shadow line the ground shows its height. In full light it shows only its colour.
        float term = mix(0.38, 1.25, smoothstep(0.80, 0.10, dot(P, L)));
        vec3 N = normalize(P - term * (0.6 + 1.1 * P.z) * (1.0 - 0.80 * flat_) * smoothstep(0.0, 0.30, P.z + 0.3 * (1.0 - flat_)) * ((hx - h0) * ex + (hy - h0) * ey) / e);
        float sea = clamp(maria(S), 0.0, 1.0) * kp[5];
        float rough = 0.5 * n3(S * 9.0) + 0.3 * n3(S * 21.0) + 0.2 * n3(S * 46.0);
        float alb = 0.84 + 0.46 * (rough - 0.5) + 2.2 * h0 * flat_;
        alb *= 1.0 - 0.50 * sea * (0.92 + 0.35 * (rough - 0.5));
        alb += 0.42 * rays(S, vec3(-0.140, -0.682, 0.718), 0.62, 5.0, 3.0) * (1.0 - 0.45 * sea) + 0.40 * rays(S, vec3(-0.337, 0.174, 0.925), 0.17, 4.0, 21.0)
             + 0.34 * rays(S, vec3(-0.610, 0.139, 0.780), 0.12, 3.5, 37.0) + 0.34 * exp(-pow2(acos(clamp(dot(S, vec3(-0.668, 0.407, 0.623)), -1.0, 1.0)) / 0.045)) + 0.26 * rays(S, vec3(0.864, -0.156, 0.479), 0.13, 3.5, 51.0);
        float lam = clamp(dot(N, L), 0.0, 1.0), day = mix(smoothstep(-0.04, 0.16, dot(P, L)), 1.0, flat_);
        float lit = mix(1.08 * pow(lam, 0.62), 1.02 * pow(max(lam, 0.02), 0.16), flat_) * day * alb;
        float es = 0.13 * (1.0 - full);                // light from the earth on the dark side
        float low = warm * smoothstep(0.75, -0.95, qs.y), dim = (1.0 - 0.38 * low) * (1.0 - 0.30 * band);
        float bg = (lit + es * alb) * dim;
        g = mix(g, 0.95 * bg, ball);
        a = mix(a, max(0.55 * smoothstep(peak - 0.45, peak + 0.45, 0.30 + 0.8 * sea), 0.9 * warm) * day, ball);
        hot = ball * 0.92 * smoothstep(0.10, 1.15, lit * dim);
        wh = mix(wh, 0.05, low * 0.9);
        ink = ball * 0.9 * (1.0 - smoothstep(0.0, 0.28, bg));
    }
}
`;

/* A nebula: folded gas with a bright core, dark dust and a few near stars. */
export const NEBULA_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q0 = (rp - ref * vec2(kp[0], kp[1])) / unit(), q = q0 * kp[2] + 11.0;
    vec2 w1 = vec2(fbm(q + 0.013 * t), fbm(q + vec2(5.2, 1.3) - 0.010 * t));
    vec2 w2 = vec2(fbm(q + 2.6 * w1 + vec2(1.7, 9.2)), fbm(q + 2.6 * w1 + vec2(8.3, 2.8) + 0.012 * t));
    float n = fbm(q + 2.2 * w2), n2 = fbm(q * 2.7 + 3.0 * w2 + 4.0);
    float r = length(q0 * vec2(1.0, 1.15) + 0.30 * (w1 - 0.5)) / kp[6], env = exp(-r * r * 1.1), core = exp(-r * r * 9.0);
    float gas = smoothstep(0.30, 0.78, n) , fil = pow(1.0 - abs(2.0 * n2 - 1.0), 5.0) * smoothstep(0.35, 0.65, w2.x);
    float d = env * (0.10 + 0.95 * gas * kp[3] + 0.60 * fil * kp[3]) + 0.75 * core * (0.4 + 0.8 * n);
    float dust = smoothstep(0.50, 0.68, fbm(q * 1.6 - 2.0 * w2 + 7.0)) * kp[4];
    d *= 1.0 - 0.88 * dust;
    d = 1.0 - exp(-1.7 * d);
    float st = sky(q0 + 5.0, 1.0 / unit(), kp[5]) * (1.0 - 0.75 * dust);
    // Near stars with a cross of light.
    float big = 0.0;
    vec2 c = floor(q0 * 3.2), f = fract(q0 * 3.2);
    for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
        vec2 k = vec2(float(i), float(j)), id = c + k;
        float h = hash(id + 6.5);
        if (h > 0.30 * kp[5]) continue;
        vec2 o = (f - k - 0.15 - 0.7 * vec2(hash(id + 1.5), hash(id + 2.5))) / 3.2;
        float b = (0.35 + 0.65 * hash(id + 3.5)) * (0.9 + 0.1 * sin(t + 30.0 * h)), dd = length(o);
        big += b * (exp(-dd / 0.0028) + 0.32 * exp(-abs(o.x) / 0.0011) * exp(-abs(o.y) / 0.016) + 0.32 * exp(-abs(o.y) / 0.0011) * exp(-abs(o.x) / 0.016) + 0.05 * exp(-dd / 0.02));
    }
    g = d + st * (1.0 - 0.6 * d) + big;
    a = smoothstep(peak - 0.35, peak + 0.35, 0.25 + 0.9 * w2.y * gas + 0.25 * fil - 0.4 * core) * smoothstep(0.02, 0.30, d);
    hot = clamp(0.75 * smoothstep(0.55, 1.0, d) * (core + 0.5 * fil) + big, 0.0, 1.0);
    ink = clamp(0.75 * dust * env * 1.4, 0.0, 0.85) * (1.0 - big);
}
`;

/* Horseshoe nebula (M17): an arc of bright gas round a dark hollow. */
export const HORSESHOE_FIELD = NEB_HEAD + `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q0 = obj(rp, kp[0], kp[1], kp[3]), q = q0 / kp[2];
    vec2 w = vec2(fb6(q * 1.6 + 1.0 + 0.012 * t), fb6(q * 1.6 + 7.0 - 0.010 * t)) - 0.5;
    vec2 w2 = vec2(fb6(q * 3.1 + 2.6 * w + 4.0), fb6(q * 3.1 + 2.6 * w + 13.0)) - 0.5;
    vec2 p = q + 0.42 * w + 0.20 * w2;
    float R = 0.62, legs = kp[5], lx = R * (1.0 + 0.10 * p.y);
    float d = p.y > 0.0 ? abs(length(p * vec2(1.0, 0.92)) - R) : abs(abs(p.x) - lx);
    float cut = smoothstep(-legs - 0.25, -legs + 0.35, p.y + 0.12 * sign(p.x));
    float n = fb6(q * 3.4 + 3.0 * w2 + 2.0), W = kp[4] * (0.75 + 0.7 * n) * (p.x < 0.0 ? 1.25 : 0.85);
    float arc = exp(-d * d / (W * W)) * cut, inside = (p.y > 0.0 ? step(length(p), R) : step(abs(p.x), lx)) * smoothstep(0.0, 0.28, d) * cut;
    float r = length(q), wide = exp(-r * r * 0.75);
    float fil = pow(1.0 - abs(2.0 * fb6(q * 4.6 + 3.4 * w2 + 6.0) - 1.0), 6.0), fil2 = pow(1.0 - abs(2.0 * fb6(q * 9.0 + 4.0 * w) - 1.0), 8.0);
    float gas = arc * (0.35 + 1.15 * smoothstep(0.28, 0.72, n)) + kp[6] * (0.75 * fil * (0.25 * wide + arc) + 0.35 * fil2 * arc) + 0.30 * wide * smoothstep(0.35, 0.75, n);
    float dust = kp[7] * (smoothstep(0.50, 0.70, fb6(q * 2.4 - 2.2 * w2 + 9.0)) * (0.25 + 0.75 * wide) * 0.85 + 0.55 * inside);
    gas *= 1.0 - 0.80 * clamp(dust, 0.0, 1.0);
    float L = 1.0 - exp(-1.65 * gas);
    // A group of young stars in the hollow lights the gas.
    float cl = 0.0;
    for (int i = 0; i < 9; i++) {
        vec2 c = 0.55 * (vec2(hash(vec2(float(i), 2.0)), hash(vec2(float(i), 5.0))) - 0.5);
        cl += exp(-length(q - c) / (0.008 + 0.010 * hash(vec2(float(i), 8.0)))) * (0.9 + 0.1 * sin(1.3 * t + 9.0 * float(i)));
    }
    float s = sky(q0 + 5.0, 1.0 / unit(), 0.6 * kp[8]) * (1.0 - 0.6 * L) * (1.0 - 0.7 * clamp(dust, 0.0, 1.0)) + near(q0 + 7.0, 0.7 * kp[8]) + cl * step(0.01, kp[8]);
    g = L + s;
    float core = arc * smoothstep(0.35, 0.8, n);
    a = smoothstep(peak - 0.50, peak + 0.30, 0.55 + 0.9 * w.y + 0.35 * fil + 0.25 * (1.0 - wide) - 0.30 * core) * smoothstep(0.02, 0.28, L);
    hot = clamp(0.95 * smoothstep(0.62, 1.0, L) * (0.35 + 0.65 * core) + s, 0.0, 1.0);
    ink = clamp(0.95 * dust * smoothstep(1.7, 0.4, r) * (1.0 - L), 0.0, 0.9);
}
`;

/* Ring nebula: the shells of gas that an old star threw off. */
export const RINGNEB_FIELD = NEB_HEAD + `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q0 = obj(rp, kp[0], kp[1], kp[4]), q = q0 / kp[2];
    q.y /= max(cos(radians(kp[3])), 0.15);
    vec2 w = vec2(fb6(q * 2.2 + 3.0 + 0.012 * t), fb6(q * 2.2 + 11.0 - 0.010 * t)) - 0.5;
    vec2 p = q + 0.13 * w;
    float r = length(p) * (1.0 + 0.012 * sin(0.25 * t)), r0 = length(q);
    vec2 dir = p / max(r, 1e-3);
    float n = fb6(q * 4.5 + 3.0 * w), W = kp[5];
    float ray = pow(noise(dir * 17.0 + 3.0), 1.6) * 0.65 + pow2(noise(dir * 41.0 + 9.0)) * 0.6;
    // Two bubbles of gas that cross each other make the ring.
    vec2 b1 = rot(0.45) * p * vec2(1.16, 0.96), b2 = rot(-0.60) * p * vec2(1.10, 0.92);
    float ew = W * (0.8 + 0.5 * n), e1 = (length(b1) - 0.60) / ew, e2 = (length(b2) - 0.62) / (0.75 * ew), ring = min(1.0, (0.75 * exp(-e1 * e1) + 0.55 * exp(-e2 * e2)) * (0.72 + 0.40 * abs(dir.y)));
    float knots = ring * smoothstep(0.50, 0.85, noise(vec2(atan(p.y, p.x) * 26.0, 3.0)) * (0.6 + 0.8 * n)) * smoothstep(0.60 - 1.4 * W, 0.60, r);
    float outer = kp[7] * (exp(-pow2((r - 0.98) / 0.12)) * (0.20 + 0.65 * ray) + 0.6 * exp(-pow2((r - 1.32) / 0.07)) * (0.1 + 0.6 * n * ray));
    float rays = 0.55 * kp[6] * ray * smoothstep(0.55, 0.85, r) * exp(-(r - 0.6) * 3.2) * step(0.5, r);
    float fill_ = 0.46 * exp(-pow(r / 0.60, 4.0)) * (0.35 + 1.1 * n), fil = pow(1.0 - abs(2.0 * fb6(q * 5.5 + 3.0 * w + 6.0) - 1.0), 6.0);
    float gas = ring * (0.40 + 0.95 * n) + 0.45 * fil * ring + 0.6 * rays + 0.55 * outer + fill_ - 0.35 * knots;
    float L = 1.0 - exp(-1.6 * max(gas, 0.0));
    float star = exp(-r0 * r0 / 0.00016) + 0.16 * exp(-r0 / 0.03);
    float s = sky(q0 + 5.0, 1.0 / unit(), 0.6 * kp[8]) * (1.0 - 0.6 * L) + near(q0 + 11.0, 0.6 * kp[8]) * smoothstep(0.4, 0.9, r0);
    g = L + star + s;
    a = smoothstep(peak - 0.45, peak + 0.25, 0.20 + 0.75 * smoothstep(0.42, 0.72, r) + 0.2 * n) * smoothstep(0.0, 0.25, L) * (1.0 - clamp(star, 0.0, 1.0));
    hot = clamp(0.75 * smoothstep(0.66, 1.0, L) + star + s, 0.0, 1.0);
    c2 = 0.85 * smoothstep(0.62, 0.30, r) * smoothstep(0.0, 0.2, L) * (1.0 - clamp(star, 0.0, 1.0));      // the thin gas inside has its own colour
    ink = 0.55 * kp[7] * smoothstep(1.7, 0.7, r) * (1.0 - L);
}
`;

/* A solar system seen at an angle. The outer planets are slower, by the
 * law of Kepler: the time goes with the radius to the power 1.5. */
export const ORBITS_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q0 = obj(rp, kp[0], kp[1], kp[4]), q = q0 / kp[2];
    float u = 1.0 / (kp[2] * unit()), se = max(sin(radians(kp[3])), 0.06), N = kp[5];
    vec2 e = vec2(q.x, q.y / se);
    float r = length(e), th = atan(e.y, e.x), px1 = u * length(vec2(e.x, e.y / se)) / max(r, 1e-3);   // orbit units per pixel
    float I = 0.0, ac = 0.0, solid = 0.0, bodyL = 0.0, bodyA = 0.0, dark = 0.0;
    for (int k = 0; k < 9; k++) {
        if (float(k) >= N) break;
        float fk = float(k), R = 0.17 + 0.83 * pow((fk + 0.35) / N, 1.15), h = hash(vec2(fk, 4.0));
        float om = 0.055 * pow(R, -1.5), ph = 6.28318 * hash(vec2(fk, 9.0)) + om * t;
        float dl = (r - R) / px1, line = ln(dl, lw());
        float back = mod(ph - th, 6.28318) / 6.28318, tr = exp(-back * 5.5) * kp[6];
        I = max(I, line * (0.13 + 0.50 * tr * tr)); ac = max(ac, line * tr);
        vec2 c = R * vec2(cos(ph), sin(ph) * se), o = q - c;
        float sz = (k == 4 ? 0.040 : k == 5 ? 0.031 : k == 6 ? 0.022 : k == 7 ? 0.021 : 0.009 + 0.006 * h) * kp[7], d = length(o) / sz, ud = u / sz;
        float m = 1.0 - smoothstep(1.0 - ud, 1.0 + ud, d);
        // The third quarter of a planet: the light comes from the sun.
        vec3 L = normalize(vec3(-c, 0.35 * (R - 0.2) + 0.12)), P = vec3(o / sz, sqrt(max(1.0 - d * d, 0.0)));
        if (m > solid) {
            float lamb = dot(P, L), tilt = P.y * 0.96 + P.x * 0.26, skin = k > 3 ? 0.62 + 0.55 * (0.6 * vn(vec2(tilt * 7.0 + 9.0 * h, fk)) + 0.4 * vn(vec2(tilt * 19.0 + 0.4 * vn(P.xy * 9.0), fk + 3.0))) : 0.55 + 0.85 * fbv(P.xy * 2.6 / max(P.z + 0.35, 0.3) + 7.0 * fk + 0.02 * t);
            solid = m; bodyL = smoothstep(-0.12, 0.95, lamb) * skin * (0.60 + 0.40 * sqrt(max(P.z, 0.0))) + 0.16 * pow(1.0 - P.z, 3.0) * smoothstep(-0.2, 0.7, lamb); bodyA = 0.30 + 0.65 * hash(vec2(fk, 21.0));
        }
        if (k == 5) {                                  // one planet has rings
            vec2 w = vec2(o.x, o.y / max(se * 0.8, 0.12)) / sz;
            float rr = length(w), ring = smoothstep(1.45, 1.55, rr) * smoothstep(2.35, 2.25, rr) * (1.0 - 0.8 * smoothstep(0.08, 0.03, abs(rr - 1.95))) * (o.y > 0.0 ? 1.0 - m : 1.0);
            I = max(I, 0.60 * ring); ac = max(ac, 0.7 * ring); if (o.y < 0.0) solid *= 1.0 - ring;
        }
    }
    // The belt of small rocks between two orbits.
    if (kp[8] > 0.01 && N > 4.5) {
        float R = 0.17 + 0.83 * pow(4.0 / N, 1.15) * 0.985, bw = 0.030;
        float an = (th - 0.055 * pow(R, -1.5) * t) / 6.28318 * 260.0;
        for (int j = 0; j < 3; j++) {
            vec2 cc = vec2(floor(an + 0.33 * float(j)), float(j)), ho = vec2(hash(cc + 1.2), hash(cc + 5.6));
            float dr = r - R - bw * (ho.y - 0.5) * 2.0, da = (fract(an + 0.33 * float(j)) - 0.2 - 0.6 * ho.x) / 260.0 * 6.28318 * r;
            I = max(I, kp[8] * (0.25 + 0.6 * ho.x * ho.y) * (1.0 - smoothstep(0.5, 1.6, length(vec2(dr, da)) / px1)));
        }
    }
    float sd = length(q), SR = 0.046, sun = 1.0 - smoothstep(SR - u, SR + u, sd), sa = atan(q.y, q.x), beam = 0.75 + 0.50 * vn(vec2(cos(sa), sin(sa)) * 5.0 + 0.06 * t), glow = (exp(-max(sd - SR, 0.0) * 26.0) + 0.30 * exp(-max(sd - SR, 0.0) * 7.0)) * beam;
    g = I + 0.62 * glow; g = mix(g, 0.05 + 0.95 * bodyL, solid); g = max(g, sun);
    g += (1.0 - solid) * (1.0 - sun) * sky(q0 + 5.0, 1.0 / unit(), kp[9]) * (1.0 - min(I, 1.0));
    float acc = mix(max(ac * 1.1, glow), bodyA, solid);
    a = max(smoothstep(peak - 0.50, peak + 0.10, acc) * smoothstep(0.0, 0.1, acc), sun);
    hot = max(max(0.98 * sun, 0.75 * exp(-max(sd - SR, 0.0) * 34.0) * (1.0 - solid)), max(0.45 * smoothstep(0.45, 1.0, bodyL) * solid, 0.35 * smoothstep(0.6, 1.0, ac) * (1.0 - solid))); wh = 0.90;
    ink = 0.85 * solid * (1.0 - smoothstep(0.0, 0.35, bodyL)) * (1.0 - sun);
}
`;

/* Comet: a straight tail of gas with threads, and a curved tail of dust. */
export const COMET_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q0 = obj(rp, kp[0], kp[1], 0.0), q = rot(-radians(kp[3])) * q0 / kp[2];
    float r = length(q), x = max(q.x, 0.0), on = smoothstep(-0.004, 0.03, q.x), u = 1.0 / unit();
    // Gas: thin threads that wave and flow away from the head.
    float w = 0.010 + 0.075 * x, wob = (noise(vec2(x * 5.0 - 0.22 * t, 3.0)) - 0.5) * 0.9 * smoothstep(0.02, 0.5, x);
    float v = q.y / w + wob, k = v + 0.7 * (noise(vec2(v * 1.1 + 4.0, x * 4.0 - 0.18 * t)) - 0.5);
    float th = 0.0;
    for (int i = 0; i < 4; i++) {
        float fi = float(i), c = (fi - 1.5) * 0.72 + 0.5 * sin(x * (2.0 + fi) - 0.10 * t + 2.0 * fi) * smoothstep(0.0, 0.6, x);
        th += exp(-pow2((k - c) / (0.16 + 0.05 * fi))) * (0.5 + 0.7 * noise(vec2(x * 7.0 - 0.3 * t, fi * 7.0)));
    }
    float ion = on * exp(-1.35 * x) * (0.50 * exp(-0.55 * v * v) + 0.55 * kp[5] * th) * smoothstep(1.45, 0.5, x);
    // Dust: a wide fan that bends away, sharp on the front edge.
    float yc = -0.36 * x * x, w2 = 0.016 + 0.21 * x, v2 = (q.y - yc) / w2;
    float prof = v2 > 0.0 ? exp(-v2 * v2 * 7.0) : exp(-v2 * v2 * 1.1);
    float str = 0.72 + 0.55 * noise(vec2(v2 * 7.0 + x * 1.5, x * 1.2 - 0.02 * t));
    float dust = on * prof * exp(-1.45 * x) * str * kp[4];
    float coma = 0.030 / (r + 0.020) * exp(-r * 6.5), nuc = exp(-r * r * 4500.0);
    float st = sky(q0, u, kp[6]);
    g = st + 0.62 * ion + 0.95 * dust + 0.75 * coma + nuc + 0.05 * exp(-r * 1.4);
    float c = (0.95 * ion + 0.30 * dust + 0.55 * coma) / max(0.62 * ion + 0.62 * dust + 0.75 * coma + 0.04, 0.04);
    a = smoothstep(peak - 0.55, peak + 0.45, c) * smoothstep(0.0, 0.12, ion + dust + coma);
    hot = clamp(0.95 * nuc + 0.75 * coma * coma + 0.30 * dust * exp(-x * 3.0) + 0.35 * st, 0.0, 1.0);
    ink = 0.35 * (1.0 - smoothstep(0.0, 0.2, g));
}
`;

/* Sun: the surface in the light of hydrogen, with threads of gas, spots,
 * loops and prominences on the edge. */
export const SUN_FIELD = NOISE_3D + `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q = obj(rp, kp[0], kp[1], 0.0);
    float R = kp[2], r = length(q) / R, u = 1.0 / (unit() * R);
    vec2 d = q / R;
    float st = sky(q, 1.0 / unit(), 0.35) * smoothstep(1.2, 1.9, r);
    g = 0.0; a = 0.0;
    float inn = smoothstep(1.0 + u, 1.0 - u, r);
    if (inn > 0.0) {
        float z = sqrt(max(1.0 - r * r, 0.0)), an = 0.008 * t;
        vec3 n = vec3(d, z);
        n.xz = rot(an) * n.xz;
        vec3 wv = vec3(n3(n * 5.0 + 0.02 * t), n3(n * 5.0 + 7.3), n3(n * 5.0 + 13.1 - 0.02 * t)) - 0.5;
        float act = smoothstep(0.54, 0.80, fb3(n * vec3(1.7, 3.0, 1.7) + 3.0));     // active regions
        float f1 = 1.0 - abs(2.0 * n3(n * 13.0 + 5.0 * wv) - 1.0), f2 = 1.0 - abs(2.0 * n3(n * 30.0 + 9.0 * wv + 0.03 * t) - 1.0);
        float fin = smoothstep(0.03, 0.008, u);
        float gr = mix(0.5, n3(n * 75.0 + 6.0 * wv + 0.10 * t), fin);
        float tex = 0.45 * f1 * f1 + 0.35 * mix(0.5, f2 * f2, smoothstep(0.05, 0.015, u)) + 0.30 * gr;
        float limb = 0.34 + 0.66 * pow(z, 0.55);
        float I = limb * (0.34 + 0.62 * kp[3] * (tex - 0.30) + 0.62 * act * (0.35 + tex));
        // Dark threads and spots.
        float fl = smoothstep(0.90, 0.99, 1.0 - abs(2.0 * n3(n * 2.6 + 0.9 * wv + 21.0) - 1.0)) * smoothstep(0.45, 0.60, n3(n * 2.0 + 40.0));
        float sp = smoothstep(0.74, 0.82, n3(n * 11.0 + 0.6 * wv + 11.0)) * smoothstep(0.25, 0.8, act + 0.25);
        I *= 1.0 - 0.55 * kp[4] * fl;
        I *= 1.0 - 0.80 * kp[4] * sp;
        I += 0.08 * smoothstep(0.12, 0.0, z);                                     // the thin bright edge
        g = I * inn;
        a = smoothstep(peak - 0.75, peak + 0.05, 0.35 + I) * inn;
        hot = clamp(1.1 * act * tex * limb + 0.35 * smoothstep(0.55, 0.95, I), 0.0, 1.0) * inn * (1.0 - kp[4] * sp);
        ink = kp[4] * (0.55 * sp + 0.30 * fl) * inn;
    }
    float h = max(r - 1.0, 0.0), ang = atan(d.y, d.x);
    vec2 dir = d / max(r, 1e-3);
    // Prominences: flames of gas that stand on the edge.
    float site = smoothstep(0.50, 0.78, noise(dir * 3.2 + vec2(5.0, 0.012 * t))), H = 0.05 + 0.24 * site * kp[5];
    vec2 pp = vec2(ang * 9.0, h * 20.0);
    pp += 1.3 * vec2(noise(pp * 0.8 + vec2(0.0, -0.10 * t)), noise(pp * 0.8 + 9.0)) - 0.65;
    float fr = 1.0 - abs(2.0 * noise(pp * vec2(1.6, 0.8) + vec2(0.0, -0.06 * t)) - 1.0);
    float pr = kp[5] * site * smoothstep(0.35, 1.0, fr) * smoothstep(H, 0.0, h) * 1.3;
    float spic = 0.42 * smoothstep(0.014 * (0.5 + 0.35 * noise(vec2(ang * 60.0, 0.2 * t)) + 0.45 * noise(vec2(ang * 230.0, 0.3 * t))), 0.0, h);
    // Loops: thin arcs that follow the magnetic field, with both feet on the edge.
    float lp = 0.0;
    for (int i = 0; i < 3; i++) {
        float fi = float(i), A = 0.75 + 2.25 * fi + 0.10 * sin(0.02 * t + fi);
        vec2 e = rot(A) * d; e = vec2(length(d) - 1.0, atan(e.y, e.x));       // x: away from the sun, y: along the edge
        if (abs(e.y) > 0.16 || e.x > 0.16) continue;
        for (int j = 0; j < 9; j++) {
            float fj = float(j), h1 = hash(vec2(fj, fi + 2.0)), h2_ = hash(vec2(fj, fi + 7.0)), hh = 0.030 + 0.075 * h1 * h1 + 0.02 * h2_, ww = 0.020 + 0.045 * h2_;
            // Both feet stand on the edge, near each other. The top leans a little to one side.
            vec2 f = vec2((e.y - 0.05 * (h2_ - 0.5) - 0.35 * (h1 - 0.5) * e.x) / ww, e.x / hh);
            float rr = length(f), dd = abs(rr - 1.0) * min(ww, hh) / max(rr, 0.5), th = 0.0014 + 0.6 * u;
            lp += (0.35 + 0.65 * noise(vec2(atan(f.x, f.y) * 2.5 + 0.35 * t, fj + 9.0 * fi))) * exp(-dd * dd / (th * th)) * (0.55 - 0.32 * f.y) * step(0.0, e.x);
        }
    }
    lp *= kp[5] * smoothstep(-0.01, 0.01, h + 0.004);
    float cor = kp[6] * exp(-h * 5.5) * (0.45 + 0.35 * noise(dir * 7.0) + 0.25 * noise(dir * 19.0));
    float o = 1.0 - inn;
    g += o * (min(pr, 1.0) * 0.80 + spic + 0.60 * cor + 0.65 * lp + st);
    a = max(a, o * clamp(pr + spic + 1.1 * cor + lp, 0.0, 1.0));
    hot += o * clamp(0.45 * pr * pr + 0.35 * lp + 0.3 * st, 0.0, 1.0);
    ink += o * 0.35 * (1.0 - smoothstep(0.0, 0.2, g));
}
`;

/* Low orbit: the edge of a planet at night, seen from a space station.
 * City lights, clouds, the thin blue line of the air, northern lights and
 * a sun that is about to rise. */
export const EARTH_FIELD = NOISE_3D + `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q = rot(radians(kp[2])) * ((rp - ref * vec2(0.5, kp[0])) / ref.y);
    q.y = -q.y;
    float R = kp[1], u = 1.0 / ref.y;
    vec2 p = q + vec2(0.0, R);
    float r = length(p) / R, h = (r - 1.0) * R;                       // h: height above the edge
    float wd = ref.x / ref.y, sa = (kp[3] - 0.5) * wd / R;            // the angle where the sun comes up
    float an = atan(p.x, p.y), ds = (an - sa) * R;
    float near_ = exp(-abs(ds) * 2.3), wide = exp(-abs(ds) * 0.9);
    float SUN = kp[4];
    float inn = smoothstep(1.0 + 0.7 * u / R, 1.0 - 0.7 * u / R, r);
    g = 0.0; a = 0.0;
    float air = 0.0;
    if (inn > 0.0) {
        vec3 n = vec3(p / R, sqrt(max(1.0 - r * r, 0.0)));
        float fi_ = 0.0045 * t, z = n.z;
        vec3 m = n; m.yz = rot(-fi_) * m.yz;                          // the ground moves towards the viewer
        vec3 s = m * 2.6 * R / 2.0;
        float land = smoothstep(0.47, 0.53, fb3(s * 1.15 + 2.0));
        vec3 wc = vec3(n3(s * 1.7 + 5.0), n3(s * 1.7 + 25.0), n3(s * 1.7 + 45.0)) - 0.5;
        float cl = smoothstep(0.50, 0.78, fb3(s * vec3(2.4, 2.4, 2.4) + 1.7 * wc + 0.006 * t)) * kp[5];
        float day = smoothstep(-0.02, 0.45, 0.62 - 1.05 * z - 0.55 * abs(ds)) * SUN;   // first light on the ground
        // Cities: bright cores, roads between them.
        float ci = 0.0;
        if (kp[6] > 0.0 && z > 0.10) {
            vec2 gq = vec2(asin(clamp(m.x, -1.0, 1.0)), atan(m.z, m.y)) * R;
            float pn = 0.5 * noise(gq * 7.0 + 3.0) + 0.5 * noise(gq * 21.0), pop = smoothstep(0.50, 0.88, pn); pop *= pop; pop += 0.05 * smoothstep(0.35, 0.6, pn);
            for (int i = 0; i < 3; i++) {
                float sc = i == 0 ? 34.0 : (i == 1 ? 80.0 : 170.0);
                vec2 c = floor(gq * sc), f = fract(gq * sc) - 0.5 - 0.5 * (vec2(hash(c + 1.3), hash(c + 7.7)) - 0.5);
                float hh = hash(c + 3.3 * float(i)), sz = (i == 0 ? 0.16 : 0.20) * (0.5 + hh), foot = sc * u;
                float dd = length(f * vec2(1.0, max(z, 0.3)));
                ci += (0.4 + 1.2 * hash(c + 21.0) * hash(c + 21.0)) * step(1.0 - 0.80 * pop, hh) * exp(-dd * dd / (sz * sz + foot * foot * 0.5)) * (i == 0 ? 1.0 : 0.65) * sz * sz / (sz * sz + foot * foot * 0.5);
            }
            vec2 rq = gq * 11.0 + 1.5 * vec2(noise(gq * 14.0), noise(gq * 14.0 + 9.0));
            float road = 1.0 - smoothstep(0.0, 0.05, abs(noise(rq) - 0.5));
            ci = (1.1 * ci + 0.30 * pop * (0.4 + noise(gq * 60.0)) + 0.16 * road * smoothstep(0.40, 0.60, pn)) * land * smoothstep(0.10, 0.35, z) * (1.0 - 0.80 * cl) * (1.0 - min(day * 1.6, 1.0)) * kp[6];
        }
        float tex = fb3(s * 5.0);
        float ground = mix(0.025, 0.055 + 0.07 * tex, land) + 0.17 * cl * (0.6 + 0.6 * tex);
        ground += day * (0.10 + 0.95 * cl * (0.45 + 0.8 * tex));
        air = exp((r - 1.0) * R * 26.0) * (0.16 + 0.75 * SUN * wide) + 0.30 * exp((r - 1.0) * R * 6.0) * SUN * near_;
        g = ground + 0.95 * ci + 0.55 * air;
        a = clamp(0.95 * air + 0.55 * day + 0.45 * ci, 0.0, 1.0);
        hot = clamp(0.80 * ci + 0.45 * day * cl, 0.0, 1.0);
        ink = 0.80 * (1.0 - smoothstep(0.02, 0.22, g));
        g *= inn; a *= inn; hot *= inn; ink *= inn;
    }
    float o = 1.0 - inn;
    if (o > 0.0) {
        float hh = max(h, 0.0);
        float line_ = exp(-hh * 75.0), upper = exp(-hh * 17.0);
        float at = line_ * (0.30 + 1.0 * SUN * wide) + upper * (0.05 + 0.60 * SUN * near_);
        // Northern lights: a low curtain that follows the edge.
        float au = 0.0;
        if (kp[7] > 0.0) {
            float xx = an * R, fold = 0.35 * (noise(vec2(xx * 2.2 + 0.03 * t, 1.0)) - 0.5);
            float band = smoothstep(0.32, 0.72, noise(vec2(xx * 1.3 + 0.02 * t + 7.0, 5.0)));
            float ray = 0.45 + 0.75 * noise(vec2((xx + fold) * 34.0, 0.10 * t)) * noise(vec2((xx + fold) * 11.0, 0.06 * t + 4.0)) * 1.6;
            float b0 = 0.020 + 0.018 * noise(vec2(xx * 3.0, 0.03 * t + 8.0));
            au = kp[7] * band * ray * smoothstep(b0 - 0.010, b0 + 0.004, hh) * exp(-max(hh - b0, 0.0) * 17.0);
            au *= 1.0 - 0.8 * SUN * near_;
        }
        float st = sky(q, u, kp[8]) * smoothstep(0.02, 0.12, hh) * (1.0 - 0.8 * SUN * near_);
        g += o * (0.80 * at + 0.75 * au + st);
        a += o * clamp(1.1 * at + 1.2 * au, 0.0, 1.0);
        hot += o * clamp(0.40 * line_ * SUN * near_ + 0.35 * st + 0.12 * au, 0.0, 1.0);
        ink += o * 0.45 * (1.0 - smoothstep(0.0, 0.15, g));
    }
    // The sun itself: a small point on the edge with a soft star shape.
    vec2 e = vec2(ds, h - 0.004);
    float dl = length(e * vec2(0.8, 1.0)), star = SUN * (exp(-dl * dl * 2600.0) + 0.012 / (dl + 0.012) * exp(-dl * 7.0));
    star += SUN * 0.35 * exp(-abs(e.y) * 260.0) * exp(-abs(e.x) * 9.0);
    g += star; hot = clamp(hot + 1.1 * star, 0.0, 1.0); a = clamp(a + star, 0.0, 1.0); ink *= 1.0 - min(star * 2.0, 1.0);
    a = clamp(a * mix(1.25, 0.65, peak), 0.0, 1.0);
}
`;

/* Warp: stars that fly past, with streaks that grow towards the edge. */
export const WARP_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q = obj(rp, kp[0], kp[1], 0.0);
    float r = length(q), an = atan(q.y, q.x) / 6.28318 + 0.5, un = unit(), s = 0.0, h_ = 0.0, ac = 0.0;
    for (int i = 0; i < 7; i++) {
        float fi = float(i), N = 38.0 + 17.0 * fi, c = floor(an * N), f = fract(an * N) - 0.5;
        float h1 = hash(vec2(c, fi + 0.5)), h2 = hash(vec2(c + 7.7, fi + 3.1)), h4 = hash(vec2(c + 2.2, fi + 9.4));
        float T = 0.055 * t * kp[3] * (0.6 + 0.8 * h2) + h1 * 9.0, id = floor(T), z = 1.0 - fract(T);
        if (hash(vec2(c + id * 1.31, fi + 6.0)) > kp[2]) continue;
        float k = 0.035 + 0.12 * hash(vec2(c + id, fi + 1.0)), L = 0.10 * kp[4] * (0.5 + h4);
        float r2 = k / max(z, 0.02), r1 = min(k / (z + L), r2 - 2.0 / un);
        float o = (f - 0.5 * (h4 - 0.5)) * 6.28318 / N * r * un;           // sideways, in pixels
        float w = (0.45 + 1.1 * min(r2, 1.2) * kp[5]) * max(un / 1000.0, 1.0);
        float along = smoothstep(r1 - 1.0 / un, mix(r1, r2, 0.85), r) * smoothstep(r2 + 1.5 / un, r2 - 0.5 / un, r);
        float I = along * exp(-o * o / (w * w)) * smoothstep(1.0, 0.75, z) * (0.35 + 0.65 * h2);
        s += I; h_ += I * smoothstep(0.6, 1.0, along); ac += I * step(peak, h4 + 0.25);
    }
    float core = kp[6] * exp(-r * 5.5), mist = kp[6] * 0.55 * fbm(vec2(an * 0.0 + q.x / (r + 0.12) * 2.2, q.y / (r + 0.12) * 2.2 + 0.08 * t)) * exp(-r * 2.4);
    g = s + 0.42 * core + 0.35 * mist;
    a = clamp(ac + 0.7 * core + 0.8 * mist, 0.0, 1.0);
    hot = clamp(0.85 * h_ + 0.40 * core * core, 0.0, 1.0);
    ink = 0.40 * (1.0 - smoothstep(0.0, 0.25, g));
}
`;

/* Meteor shower: stars, a faint band of light, and meteors from one point. */
export const METEORS_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / ref.y, wd = ref.x / ref.y;
    vec2 q = rp / ref.y, m = rot(0.6) * (q - vec2(0.5 * wd, 0.5));
    float band = exp(-pow2(m.y * 3.2)) * kp[5], dust = fbm(m * 5.0 + 3.0);
    g = 0.03 + 0.42 * band * smoothstep(0.25, 0.8, dust) + sky(q, u, kp[4]) + 0.7 * sky(q * 1.7 + 4.0, 1.7 * u, kp[4] * band);
    a = 0.80 * band * dust; ink = 0.35 * (1.0 - band);
    vec2 from = vec2(kp[0] * wd, -0.25);
    for (int i = 0; i < 12; i++) {
        float f = float(i); if (f >= kp[1]) break;
        float T = 5.0 + 6.0 * hash(vec2(f, 1.5)), ph = t * 0.45 * kp[3] / T + hash(vec2(f, 7.5)), n = floor(ph), s = fract(ph);
        // Each meteor crosses in the first part of its turn. Then the sky is empty.
        float go = s / 0.35; if (go > 1.0) continue;
        vec2 at = vec2(wd * hash(vec2(n, f + 0.3)), 0.05 + 0.75 * hash(vec2(n, f + 5.3))), dir = normalize(at - from);
        float L = kp[2] * (0.16 + 0.22 * hash(vec2(n, f + 9.1))), life = smoothstep(0.0, 0.15, go) * smoothstep(1.0, 0.65, go);
        vec2 d = q - (at + dir * (go - 0.3) * 0.55);
        float al = -dot(d, dir), ac = abs(dot(d, vec2(-dir.y, dir.x))), tail = al > 0.0 ? max(1.0 - al / L, 0.0) : 0.0, w = lw() * u * (0.6 + 1.3 * tail);
        float core = (1.0 - smoothstep(w * 0.5, w * 0.5 + u, ac)) * tail * tail + 0.22 * exp(-ac / (0.006 * tail + 0.0005)) * tail * tail, head = exp(-dot(d, d) / 0.000020) + 0.25 * exp(-length(d) / 0.010);
        g += life * (0.95 * core + head); a = max(a, life * clamp(core * 1.4 + head, 0.0, 1.0)); hot = max(hot, life * clamp(head + core * tail * 0.6, 0.0, 1.0));
    }
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

/* ---- Added in version 1.2.0 ---- */
/* A tunnel of gas and stars that bends in front of you. The noise repeats
 * along the tunnel, so it stays sharp after many hours. */
export const WORMHOLE_FIELD = `
float np(vec3 p, float per) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    vec2 o = i.xy + mod(i.z, per) * vec2(37.0, 17.0), q = i.xy + mod(i.z + 1.0, per) * vec2(37.0, 17.0), e = vec2(1.0, 0.0);
    return mix(mix(mix(h3(o), h3(o + e), f.x), mix(h3(o + e.yx), h3(o + 1.0), f.x), f.y), mix(mix(h3(q), h3(q + e), f.x), mix(h3(q + e.yx), h3(q + 1.0), f.x), f.y), f.z);
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q = obj(rp, kp[0], kp[1], 0.0); float T = 0.10 * t, z = -log(max(length(q), 0.07));
    q -= min(0.022 * kp[3], 0.034) * z * vec2(sin(0.4 * z + 1.3 * T), cos(0.4 * z + T));
    float r = max(length(q), 0.003), lr = -log(r), v = lr * 1.5 + 1.6 * T * kp[2], tw = atan(q.y, q.x) + 0.8 * kp[4] * lr;
    vec3 w = vec3(cos(tw) * 1.5 + 9.0, sin(tw) * 1.5 + 9.0, v); float n = 0.0, am = 0.52, pr = 32.0;
    for (int i = 0; i < 5; i++) { n += am * np(w, pr); w = w * 2.0; pr *= 2.0; am *= 0.52; }
    float gas = smoothstep(0.34, 0.86, n), li = exp(-1.25 * r) * smoothstep(0.0, 0.10, r), rib = pow(0.5 + 0.5 * cos(6.28318 * v * 2.0), 10.0) * kp[6];
    float st = 0.0;
    for (int L = 0; L < 2; L++) {
        float f = float(L), na = 40.0 + 30.0 * f; vec2 s = vec2(fract(tw / 6.28318) * na, v * (4.0 + 2.0 * f)), c = floor(s), k = fract(s) - 0.5; c.y = mod(c.y, 241.0);
        float h = h3(c + 13.0 * f + 0.3); if (h > kp[5] * 0.45) continue;
        float wx = max(0.10, 0.8 * na / (6.28318 * r * unit())); st += exp(-k.x * k.x / (wx * wx)) * exp(-k.y * k.y * 14.0) * (0.3 + 0.7 * h3(c + 4.4)) * smoothstep(0.03, 0.35, r);
    }
    float core = exp(-r * r / 0.0035) + 0.55 * exp(-r * 9.0);
    g = 0.02 + (1.05 * gas * gas + 0.35 * rib * (0.35 + n)) * li + 0.85 * st + core; a = clamp((0.95 * gas + 0.4 * rib) * mix(1.35, 0.6, peak) + 0.5 * exp(-r * 6.0), 0.0, 1.0);
    hot = clamp(0.9 * core + 0.35 * st + 0.4 * li * smoothstep(0.75, 1.0, gas), 0.0, 1.0); ink = 0.7 * (1.0 - gas) * (1.0 - smoothstep(0.0, 0.5, g));
}
`;

/* Two heavy stars circle each other, and waves run out over a net. */
export const GWAVES_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float ti = max(sin(radians(kp[3])), 0.12), sc = 1.0 / max(kp[2], 0.05), T = 0.22 * t * kp[6], u = sc / unit();
    vec2 s = obj(rp, kp[0], kp[1], 0.0) * sc, q = vec2(s.x, s.y / ti);
    float r = length(q), ph = 13.0 * kp[4] * r - 2.0 * atan(q.y, q.x) - 2.0 * T, am = smoothstep(0.10, 0.40, r) * exp(-0.55 * r);
    // The net goes up and down with the waves. More than this, and it folds.
    q.y -= min(0.030 * kp[5] / kp[4], 0.05) * am * sin(ph) * sqrt(1.0 - ti * ti) / ti;
    float far_ = exp(-0.55 * r), up = min(kp[5], 1.6) * am * (0.5 + 0.5 * sin(ph)), n = 12.0, uy = 1.6 * n * u / ti;
    float net = max(contour(q.x * n, n * u), contour(q.y * n, uy) * smoothstep(1.2, 0.5, uy)) * smoothstep(0.7, 0.2, uy);
    g = 0.03 + 0.7 * sky(rp / ref.y, 1.0 / ref.y, kp[7]) * (1.0 - far_) + far_ * (0.10 + 0.05 * net) + 0.17 * up * up + net * (0.10 + 0.62 * up) * smoothstep(0.02, 0.2, far_); a = up * 1.2 + 0.25 * net * far_;
    hot = 0.55 * net * up * up; ink = 0.45 * (1.0 - clamp(1.6 * up + 0.4 * far_, 0.0, 1.0));
    for (int i = 0; i < 2; i++) {
        float sg = i == 0 ? 1.0 : -1.0; vec2 c = 0.115 * sg * vec2(cos(T), sin(T)); float d = length(s - vec2(c.x, c.y * ti + 0.02)), R = 0.046;
        float gl = exp(-max(d - R, 0.0) * 16.0), b = 1.0 - smoothstep(R - 1.5 * u, R + 1.5 * u, d), li = sqrt(max(1.0 - d * d / (R * R), 0.0));
        g += 0.55 * gl; a = max(a, gl); g = mix(g, 0.55 + 0.45 * li, b); hot = max(hot, max(0.35 * gl * gl, b * (0.45 + 0.4 * li))); ink *= 1.0 - gl;
    }
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

/* Supernova remnant: expanding lacy shockwave shell around a luminous central
 * pulsar core. */
export const SUPERNOVA_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q0 = obj(rp, kp[0], kp[1], 0.0), q = q0 / max(kp[2], 0.08);
    float T = t * kp[5];
    float r = length(q), th = atan(q.y, q.x);
    // Warped radial coordinate for shredded lacy shockwave filaments.
    vec2 dir = q / max(r, 0.001);
    float n1 = fbv(dir * 3.2 + vec2(r * 2.2 - 0.08 * T, 1.7));
    float n2 = fbv(q * 5.2 + 1.4 * vec2(n1, fbv(q * 3.8 + 4.3)) - 0.05 * T);
    float shellR = 0.72 + 0.16 * (n1 - 0.5) + 0.03 * sin(0.25 * T);
    float dr = abs(r - shellR);
    float veil = exp(-dr * dr / 0.022) * (0.45 + 0.95 * pow(1.0 - abs(2.0 * n2 - 1.0), 3.0)) * kp[3];
    float innerFil = smoothstep(0.95, 0.15, r) * pow(1.0 - abs(2.0 * fbv(q * 7.5 - 0.06 * T) - 1.0), 4.0) * 0.65 * kp[3];
    float halo = exp(-abs(r - shellR) * 4.5) * 0.42 * kp[3];
    float core = kp[4] * (exp(-r * r * 140.0) + 0.48 * exp(-r * 6.5));
    float st = sky(q0 + 6.0, 1.0 / unit(), kp[6]) * (1.0 - clamp(veil * 0.7, 0.0, 1.0));

    float tot = veil + innerFil + halo + core;
    g = 0.02 + (1.0 - exp(-1.35 * tot)) + st;
    a = clamp(0.95 * veil + 0.75 * halo + 0.5 * innerFil + 0.6 * core, 0.0, 1.0);
    c2 = clamp(0.85 * innerFil + 0.45 * halo * (1.0 - veil), 0.0, 1.0);
    hot = clamp(0.92 * core + 0.58 * veil * veil + 0.3 * st, 0.0, 1.0);
    ink = 0.45 * (1.0 - clamp(tot * 1.4, 0.0, 1.0));
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

/* Star chart (Constellation): celestial cartography sky map with equatorial
 * arcs, ecliptic degree rings and fine geometric constellation links. */
export const CONSTELLATION_FIELD = `
vec2 chartStar(vec2 id) {
    vec2 m = mod(id, 251.0);
    return id + 0.22 + 0.56 * vec2(h3(m + 1.3), h3(m + 7.9));
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / ref.y;
    float T = t * kp[4];
    vec2 q0 = (rp - 0.5 * ref) / ref.y;
    vec2 q = rot(0.015 * T) * q0;
    float r = length(q), th = atan(q.y, q.x);

    // Subtle Milky Way wash across the chart.
    vec2 mw = rot(0.55) * q;
    float band = exp(-mw.y * mw.y * 8.5) * fbv(mw * 4.0 + 3.0) * kp[5];
    g = 0.025 + 0.22 * band;
    a = 0.55 * band;
    ink = 0.38 * (1.0 - band);
    hot = 0.0;

    // Celestial coordinate rings and meridian arcs.
    if (kp[2] > 0.01) {
        float rings = ln((fract(r * 4.5 + 0.5) - 0.5) / 4.5 / u, 0.85 * lw());
        float spokes = ln(abs(fract(th * 12.0 / 6.28318 + 0.5) - 0.5) * 6.28318 / 12.0 * r / u, 0.75 * lw()) * smoothstep(0.08, 0.20, r);
        float eclip = ln(abs(length(q - vec2(0.08, -0.06)) - 0.42) / u, 1.15 * lw());
        float grid = (0.22 * max(rings, spokes) + 0.42 * eclip) * kp[2];
        g += grid; a = max(a, grid * 1.4);
    }

    // Constellations: crisp star nodes linked by delicate geometric lines.
    float sc = 3.2 + 5.5 * kp[0];
    vec2 s = q * sc + vec2(4.0, 2.0), c = floor(s);
    float us = sc * u;
    vec2 P[9];
    for (int j = 0; j < 3; j++) for (int i = 0; i < 3; i++) P[j * 3 + i] = chartStar(c + vec2(float(i) - 1.0, float(j) - 1.0));
    for (int k = 0; k < 9; k++) {
        if (k == 4) continue;
        vec2 A = P[4], B = P[k];
        vec2 v = B - A;
        float len = length(v);
        float pairH = h3(mod(floor(A) + floor(B), 251.0) + 3.1);
        if (len > 0.65 + 0.65 * kp[1] || pairH > kp[1]) continue;
        float m = clamp(dot(s - A, v) / max(dot(v, v), 1e-5), 0.0, 1.0);
        float d = length(s - A - v * m);
        float line = (1.0 - smoothstep(0.35 * us, 1.35 * us, d)) * smoothstep(0.08, 0.16, m) * smoothstep(0.92, 0.84, m);
        g += 0.36 * line; a = max(a, 0.82 * line);
    }
    for (int k = 0; k < 9; k++) {
        vec2 d = s - P[k];
        float h = h3(mod(floor(P[k]), 251.0) + 9.7);
        float tw = 1.0 - kp[3] * 0.28 * (0.5 + 0.5 * sin(t * 1.6 + 50.0 * h));
        float dist = length(d);
        float core = exp(-dist * dist / (0.0012 + 0.0025 * h)) * tw;
        float crossS = h > 0.68 ? (exp(-abs(d.x) / 0.012) * exp(-abs(d.y) / 0.11) + exp(-abs(d.y) / 0.012) * exp(-abs(d.x) / 0.11)) * 0.45 * tw : 0.0;
        g += core + crossS;
        a = max(a, clamp(core * 0.8 + crossS * 1.2, 0.0, 1.0));
        hot = max(hot, clamp(0.85 * core + 0.45 * crossS, 0.0, 1.0));
    }
    g += 0.55 * sky(q, u, 0.45);
    ink *= 1.0 - clamp(g, 0.0, 1.0);
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;
