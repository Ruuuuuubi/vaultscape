/* Retro grid: the striped sun and the moving floor of an old video game. */
export const RETRO_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float y = rp.y / ref.y, wd = ref.x / ref.y, x = rp.x / ref.y - kp[0] * wd, u = 1.0 / ref.y, HZ = kp[1], up = HZ - y;
    g = 0.0; a = 0.0;
    if (up > 0.0) {
        vec2 so = vec2(x, up - 0.62 * kp[2]);
        float sd = length(so), R = kp[2], disc = smoothstep(R + u, R - u, sd), v = clamp((so.y + R) / (2.0 * R), 0.0, 1.0);
        // The gaps between the stripes get wider towards the bottom.
        float st = fract(v * 13.0 - 0.05 * t), gapw = mix(0.62, 0.0, smoothstep(0.0, 0.62, v)) * kp[3], aa = 13.0 * u / (2.0 * R);
        float cut = 1.0 - smoothstep(gapw - aa, gapw + aa, st); if (gapw <= 0.01) cut = 0.0;
        disc *= 1.0 - cut;
        float halo = exp(-max(sd - R, 0.0) * 5.0);
        g = 0.05 + 0.28 * halo * (1.0 - smoothstep(R, R - 0.02, sd)) + 0.22 * exp(-up * 7.0) + sky(vec2(x, up), u, kp[6]) * (1.0 - halo * 0.8) * smoothstep(0.0, 0.2, up);
        a = 0.7 * halo + 0.6 * exp(-up * 7.0);
        g = mix(g, 0.62 + 0.34 * v, disc); a = max(a, disc * mix(1.0, 0.75, v)); hot = disc * 0.62 * smoothstep(0.35, 1.0, v);
        ink = 0.35 * (1.0 - halo) * smoothstep(0.0, 0.5, up);
        // Mountains with a wire mesh.
        if (kp[5] > 0.0) {
            for (int i = 0; i < 2; i++) {
                float f = float(i), n = 7.0 + 4.0 * f, xx = (x + 3.0 * wd + 0.37 * f) * n, c = floor(xx), fr = fract(xx), side_ = smoothstep(0.10, 0.75, abs(x) / (0.5 * wd));
                float ha = hash(vec2(c, 3.0 + f)), hb = hash(vec2(c + 1.0, 3.0 + f)), h = mix(ha, hb, fr) * (0.10 + 0.95 * side_) * mix(0.26, 0.13, f) * kp[5];
                float in_ = smoothstep(-u, u, h - up);
                float slp = (hb - ha) * n * 0.25, ln1 = ln((h - up) / u / sqrt(1.0 + slp * slp), 1.6 * lw());
                float w1 = ln(fr / n / u, 1.0) + ln((1.0 - fr) / n / u, 1.0) + ln((fr - up / max(h, 1e-3) * 0.999) / n / u * 0.7, 1.0);
                g = mix(g, 0.05 + 0.05 * f, in_); a *= 1.0 - in_; hot *= 1.0 - in_; ink = mix(ink, 0.75, in_);
                float l = clamp(ln1 + 0.30 * w1 * in_, 0.0, 1.0); g += 0.60 * l; a = max(a, 0.85 * l);
            }
        }
    } else {
        float d = -up + 0.0025, z = 0.16 / d, n = kp[4], X = x * z * n * 0.62, Z = z * n * 0.62 + 0.35 * t * kp[7];
        float gx = u * z * n * 0.62 * sqrt(1.0 + x * x / (d * d)), gz = u * z / d * n * 0.62;
        float dx = abs(fract(X - 0.5) - 0.5) / gx, dz = abs(fract(Z - 0.5) - 0.5) / gz, w = lw() * (0.8 + 1.8 * smoothstep(0.0, 0.5, d));
        float lx = (1.0 - smoothstep(0.5 * w, 0.5 * w + 1.0, dx)) * smoothstep(0.45, 0.12, gx), lz = (1.0 - smoothstep(0.5 * w, 0.5 * w + 1.0, dz)) * smoothstep(0.45, 0.12, gz);
        float gl = 0.30 * exp(-dx * gx * 14.0) + 0.30 * exp(-dz * gz * 14.0);
        float L = max(lx, lz), hz = exp(-d * 16.0), refl = exp(-abs(x) * (3.0 + 5.0 * d) / max(kp[2] * 3.0, 0.05)) * exp(-d * 3.0);
        g = 0.05 + 0.62 * L + 0.32 * gl * smoothstep(0.45, 0.10, gz) + 0.38 * hz + 0.24 * refl;
        a = clamp(0.95 * L + 0.8 * hz + 0.7 * refl + gl, 0.0, 1.0); hot = 0.30 * L * smoothstep(0.02, 0.3, d) + 0.25 * hz * refl;
        ink = 0.65 * (1.0 - clamp(L + hz + refl + gl, 0.0, 1.0));
    }
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

/* Quasicrystal: waves from many directions. The pattern has order, but it
 * never repeats. */
export const QUASI_FIELD = `
float wave(vec2 q) {
    float s = 0.0, N = kp[0];
    for (int i = 0; i < 11; i++) {
        float fi = float(i); if (fi >= N) break;
        float an = 3.14159 * fi / N;
        s += cos(dot(q, vec2(cos(an), sin(an))) + kp[4] * 0.9 * sin(0.045 * t * (0.7 + 0.8 * hash(vec2(fi, 2.0))) + 5.0 * fi));
    }
    return s / N;
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float sc = kp[1] * 6.28318 / ref.y;
    vec2 q = rot(0.004 * t * kp[4]) * (rp - 0.5 * ref) * sc;
    float v = wave(q), vx = wave(q + vec2(sc, 0.0)) - v, vy = wave(q + vec2(0.0, sc)) - v, sl = length(vec2(vx, vy));
    float n = kp[2], L = n > 0.0 ? (1.0 - smoothstep(0.3, 1.25, abs(fract(v * n) - 0.5) / max(sl * n, 1e-4) / lw())) * smoothstep(0.8, 0.35, sl * n) : 0.0;
    float hi = smoothstep(0.10, 0.75, v), lo = smoothstep(-0.05, -0.42, v);
    float slow = 0.45 + 0.75 * fbm(rp / ref.y * 1.6 + 0.015 * t);
    float rel = clamp(0.5 - 0.45 * (vx + vy) / max(sc, 1e-5) , 0.0, 1.0);
    g = 0.05 + kp[3] * slow * (0.62 * hi + 0.30 * rel * smoothstep(-0.3, 0.3, v)) + mix(0.95, 0.42, min(kp[3] * 2.0, 1.0)) * L * slow;
    a = clamp(smoothstep(peak - 0.45, peak + 0.25, hi * slow + 0.25) * (0.3 + 0.7 * hi) + mix(0.8, 0.25, min(kp[3] * 2.0, 1.0)) * L, 0.0, 1.0);
    hot = 0.60 * smoothstep(0.62, 1.0, v) * slow * kp[3];
    ink = 0.60 * lo * kp[3];
}
`;

/* Honeycomb: cells that rise and sink in a slow wave, lit from the side. */
export const HEX_FIELD = `
float cellH(vec2 id) { return clamp(0.5 + kp[2] * (fbm(id * 0.13 * kp[4] + vec2(0.05, 0.03) * t) - 0.5) * 2.6 + 0.16 * kp[2] * (hash(id + 0.5) - 0.5), 0.0, 1.0); }
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 p = (rp - 0.5 * ref) / ref.y * kp[0], R = vec2(1.0, 1.7320508), H = 0.5 * R;
    float u = kp[0] / ref.y;
    vec2 A = mod(p, R) - H, B = mod(p - H, R) - H, v = dot(A, A) < dot(B, B) ? A : B, id = floor((p - v) * 2.0 + 0.5);
    vec2 q = abs(v);
    float d = 0.5 - max(q.x, dot(q, vec2(0.5, 0.8660254)));     // the distance from the edge
    float h = cellH(id), gapW = kp[1], ins = smoothstep(gapW - u, gapW + u, d);
    vec2 nn = q.x > dot(q, vec2(0.5, 0.8660254)) ? vec2(sign(v.x), 0.0) : sign(v) * vec2(0.5, 0.8660254);
    float bev = smoothstep(gapW + 0.075, gapW + 0.045, d) * ins, lit = dot(nn, vec2(-0.50, -0.866));
    float grad = 0.5 - 0.55 * dot(v, vec2(0.50, 0.866));
    float face = 0.05 + 0.62 * h * h * (0.70 + 0.6 * grad);
    g = ins * (face + kp[3] * bev * max(lit, 0.0) * (0.18 + 0.55 * h));
    float up = smoothstep(peak - 0.22, peak + 0.18, h);
    a = ins * up;
    hot = ins * (0.40 * smoothstep(0.80, 1.0, h) + 0.55 * kp[3] * bev * max(lit, 0.0) * up);
    ink = max((1.0 - ins) * 0.95, ins * (0.45 * (1.0 - h) + 0.55 * kp[3] * bev * max(-lit, 0.0)));
}
`;

/* A Julia set. The distance to the set gives thin, clean threads. */
export const FRACTAL_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 z = obj(rp, kp[0], kp[1], kp[6]) / kp[2] * 1.25, dz = vec2(1.0, 0.0);
    float u = 1.25 / (kp[2] * unit()), th = radians(kp[3]) + 0.035 * kp[5] * sin(0.11 * t), r2 = 0.0, n = 0.0, trap = 9.0;
    vec2 c = kp[4] * (1.0 + 0.004 * kp[5] * sin(0.17 * t)) * vec2(cos(th), sin(th));
    float esc = 0.0;
    for (int i = 0; i < 140; i++) {
        dz = 2.0 * vec2(z.x * dz.x - z.y * dz.y, z.x * dz.y + z.y * dz.x);
        z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + c;
        r2 = dot(z, z); trap = min(trap, r2);
        if (r2 > 900.0) { esc = 1.0; break; }
        n += 1.0;
    }
    float ins = (1.0 - esc) * step(dot(dz, dz), 1e-6);
    esc = 1.0 - ins;
    float d = esc * 0.5 * sqrt(r2 / max(dot(dz, dz), 1e-20)) * log(max(r2, 1.001));
    float sm = n + 1.0 - log2(max(0.5 * log(max(r2, 1.001)), 1e-3));
    float thread = 0.80 * exp(-d / (3.0 * u)), glow = exp(-d * 9.0), wide = exp(-d * 2.0);
    float ld = log(max(d, 1e-6)), band = esc * (0.5 + 0.5 * cos(6.28318 * (ld * 1.2 + 0.06 * t))) * smoothstep(2.0 * u, 12.0 * u, d);
    float s = smoothstep(4.0, 60.0, sm), wave = 0.42 + 0.58 * pow(0.5 + 0.5 * cos(sm * 0.42 - 0.25 * t), 1.5);
    g = esc * (0.90 * thread * (0.4 + 0.6 * s) * wave + 0.42 * glow + 0.10 * wide + 0.28 * kp[7] * pow(band, 6.0) * wide);
    a = esc * smoothstep(peak - 0.45, peak + 0.35, 0.35 + 0.55 * glow - 0.35 * thread * s + 0.25 * band * kp[7]) * smoothstep(0.0, 0.12, g);
    hot = esc * thread * smoothstep(0.10, 0.8, s) * wave * wave;
    ink = max(ins * (0.55 + 0.45 * smoothstep(0.0, 0.25, trap)), 0.45 * wide * (1.0 - glow));
}
`;

/* A vinyl record. The grooves are rings, so a lamp gives two bright wedges
 * that stand still while the label turns. */
export const VINYL_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q = obj(rp, kp[0], kp[1], 0.0) / kp[2];
    float u = 1.0 / (kp[2] * unit()), r = length(q), th = atan(q.y, q.x), spin = 0.7 * t;
    float disc = 1.0 - smoothstep(1.0 - u, 1.0 + u, r), LB = kp[6], la = radians(90.0 - kp[7]);
    g = 0.0; a = 0.0;
    ink = 0.35 * exp(-max(r - 1.0, 0.0) * 9.0) * (1.0 - disc);
    if (r > 1.0 + u) return;
    float x = (r - LB - 0.05) / (0.965 - LB - 0.05), play = step(0.0, x) * step(x, 1.0);
    float tk = kp[5], ti = floor(x * tk), tf = fract(x * tk), gap = play * smoothstep(0.035, 0.012, min(tf, 1.0 - tf)) * step(0.02, x) * step(x, 0.98);
    float loud = 0.55 + 0.75 * noise(vec2(x * 30.0, 3.0 + ti)) * (0.6 + 0.6 * hash(vec2(ti, 2.0)));
    float G = kp[3], wob = 0.05 * (noise(vec2(r * 34.0, 1.0)) - 0.5) + 0.02 * sin(spin + r * 3.0);
    float wdg = pow(abs(cos(th - la + wob)), 14.0) + 0.45 * pow(abs(cos(th - la - 1.15 + 2.0 * wob)), 40.0) + 0.05;
    float ring = 0.5 + 0.5 * cos(6.28318 * r * G), rf = smoothstep(0.55, 0.20, G * u);
    float fine = 0.65 + 0.70 * noise(vec2(r * G * 0.9, 7.0));
    float L = wdg * kp[4] * mix(1.0, 0.35 + 1.1 * ring, rf) * fine * mix(1.0, loud, play) * mix(0.55, 1.0, play);
    L *= mix(1.0, 0.35, gap);
    float body = 0.035 + 0.03 * ring * rf * play;
    g = body + 0.85 * L;
    a = smoothstep(peak - 0.35, peak + 0.45, L * (0.55 + 0.6 * x));
    hot = 0.75 * smoothstep(0.65, 1.35, L);
    ink = 0.95 * (1.0 - clamp(L * 2.2, 0.0, 1.0));
    float rim = smoothstep(4.0 * u + 0.008, 0.0, abs(r - 0.985));
    g += 0.30 * rim * (0.3 + wdg);
    // The label turns with the record.
    float lab = 1.0 - smoothstep(LB - u, LB + u, r);
    if (lab > 0.0) {
        vec2 w = rot(spin) * q / LB;
        float lr = length(w), hole = 1.0 - smoothstep(0.075 - u / LB, 0.075 + u / LB, lr), uu = u / LB;
        float txt = 0.0;
        for (int i = 0; i < 4; i++) {
            float yy = 0.52 - 0.13 * float(i) - (i > 1 ? 0.62 : 0.0), hw = 0.50 - 0.12 * float(i > 1 ? i - 2 : 1 - i);
            float inl = smoothstep(0.030 + uu, 0.030 - uu, abs(w.y - yy)) * step(abs(w.x), hw);
            txt = max(txt, inl * step(0.32, noise(vec2(w.x * 26.0 + 31.0 * float(i), 2.0))));
        }
        float lr2 = max(ln((lr - 0.93) / uu, lw()), ln((lr - 0.30) / uu, lw()));
        float lg = 0.50 + 0.10 * wdg + 0.05 * noise(w * 30.0);
        g = mix(g, lg * (1.0 - 0.75 * max(txt, 0.7 * lr2)), lab);
        a = mix(a, 1.0 - 0.6 * txt, lab); hot = mix(hot, 0.0, lab);
        ink = mix(ink, max(0.65 * txt, hole), lab);
        g *= 1.0 - hole; a *= 1.0 - hole;
    }
    g *= disc; a *= disc; hot *= disc; ink = mix(0.35, ink, disc);
}
`;

/* Ink: a drop of ink that folds and curls in water. */
export const INK_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q = (rp - 0.5 * ref) / ref.y * kp[0], s = q;
    float T = 0.035 * t;
    vec2 w1 = vec2(fbm(q + T), fbm(q + vec2(5.2, 1.3) - T)) - 0.5;
    vec2 w2 = vec2(fbm(q + 3.2 * kp[1] * w1 + vec2(1.7, 9.2) + 0.7 * T), fbm(q + 3.2 * kp[1] * w1 + vec2(8.3, 2.8) - 0.6 * T)) - 0.5;
    float v = fbm(q + 3.4 * kp[1] * w2);
    float d = smoothstep(0.50 - 0.30 * (1.0 - kp[2]) - 0.05, 0.62 + 0.25 * (1.0 - kp[2]), v + 0.20 * length(w2));
    float fold = clamp(1.0 - abs(2.0 * fract(v * 5.0 + 2.0 * w2.x) - 1.0) * 1.5, 0.0, 1.0);
    g = 0.05 + d * (0.22 + 0.95 * smoothstep(0.35, 0.72, v) * (0.6 + 0.8 * w2.x + 0.5)) * 0.62 + 0.38 * kp[3] * fold * fold * (0.25 + 0.75 * d);
    a = smoothstep(peak - 0.35, peak + 0.25, 0.55 + 1.5 * w1.x + 0.5 * w2.y) * smoothstep(0.05, 0.6, d);
    ink = 0.5 * (1.0 - smoothstep(0.0, 0.35, d));
    hot = 0.35 * kp[3] * fold * fold * fold * d;
}
`;

/* Mesh gradient: five soft blobs of light drift slowly on their own paths,
 * and a slow noise bends their shapes. Two blobs carry the accent colour.
 * Without dither a fine grain stays on top, as in a grainy gradient. */
export const MESH_CORE = `
void mesh(vec2 q, out float L, out float A, out float C) {
    q += 0.25 * (vec2(fbm(q * 1.2 + 0.03 * t), fbm(q * 1.2 + vec2(5.2, 1.3) - 0.025 * t)) - 0.5);
    float wd = ref.x / ref.y;
    L = 0.0; A = 0.0; C = 0.0;
    for (int k = 0; k < 5; k++) {
        float fk = float(k);
        vec2 c = vec2((0.30 + 0.5 * wd) * sin(0.031 * t * (1.0 + 0.37 * fk) + 2.1 * fk), 0.42 * cos(0.027 * t * (1.0 + 0.29 * fk) + 1.3 * fk + 0.5));
        float r = (0.24 + 0.04 * fk) * kp[0];
        float w = exp(-dot(q - c, q - c) / (r * r));
        if (k == 0) L += 0.8 * w; else if (k < 3) A += w; else C += w;
    }
}
void meshShade(float L, float A, float C, out float g, out float a) {
    float tot = L + A + C + 0.05;
    g = 0.06 + 0.90 * (1.0 - exp(-1.5 * (L + A + C)));
    // Linear shares, so the colours blend into each other.
    float k = 1.6 - peak;                    // Accent share
    a = clamp(A / tot * k, 0.0, 1.0);
    c2 = clamp(C / tot * k, 0.0, 1.0);
    vivid = 1.0; ownC = 1.0;
}
`;

export const MESH_FIELD = `
void field(vec2 rp, vec2 p, float px, out float g, out float a) {
    float L, A, C;
    mesh((rp - 0.5 * ref) * px, L, A, C);
    meshShade(L, A, C, g, a);
    if (dith < 0.5) g += 0.05 * kp[1] * (h3(rp) - 0.5);   // the grain
}
`;

/* Fluted glass: the mesh gradient seen through a sheet of
 * vertical glass ribs. Each rib is a small lens: it shows a magnified,
 * mirrored slice of what is behind it. A thin highlight and a dark groove
 * mark each rib. */
export const FLUTED_FIELD = `
void field(vec2 rp, vec2 p, float px, out float g, out float a) {
    float cell = floor(rp.x / ribW), u = fract(rp.x / ribW);
    vec2 sp = vec2((cell + 0.5) * ribW + (0.5 - u) * ribW * 2.6, rp.y + 0.02 * ref.y * sin(6.2832 * u));
    float L, A, C;
    mesh((sp - 0.5 * ref) * px, L, A, C);
    meshShade(L, A, C, g, a);
    g *= 0.78 + 0.30 * sin(3.1416 * u);                       // round rib
    g += 0.16 * exp(-pow2((u - 0.22) / 0.06));             // highlight
    g *= 1.0 - 0.45 * kp[1] * exp(-pow2(min(u, 1.0 - u) / 0.035)); // groove
    if (dith < 0.5) g += 0.03 * (h3(rp) - 0.5);
}
`;

/* Paper: a calm sheet of handmade paper. Uneven pulp, long
 * fibres in two directions and a fine tooth. A soft raking light moves
 * slowly across the sheet. A few fibres carry the accent colour. */
export const PAPER_FIELD = `
void field(vec2 rp, vec2 p, float px, out float g, out float a) {
    vec2 q = p * 18.0;
    q += 0.6 * vec2(noise(q * 0.7), noise(q * 0.7 + 4.1));   // bends the fibres
    float fibre = 0.0;
    for (int k = 0; k < 4; k++) {
        float an = 0.4 + 0.8 * float(k);
        vec2 r = mat2(cos(an), sin(an), -sin(an), cos(an)) * q;
        fibre += smoothstep(0.80, 0.93, noise(r * vec2(3.5, 30.0) + 3.3 * float(k)));
    }
    float pulp = fbm(p * 5.0);
    float light = 0.5 + 0.5 * sin(0.05 * t + p.x * 0.8 - p.y * 0.5);
    g = 0.08 + 0.26 * kp[1] * pulp * (0.7 + 0.3 * light) + 0.22 * kp[0] * fibre * (0.6 + 0.4 * light) + 0.07 * (h3(rp) - 0.5);
    float f3 = noise(mat2(0.80, 0.60, -0.60, 0.80) * q * vec2(3.0, 34.0) + 19.0);
    float lo = 0.82 + 0.15 * peak;
    a = smoothstep(lo, lo + 0.04, f3);
    g = max(g, 0.35 * a);
    float half_ = step(0.5, noise(q * 0.9 + 31.0));
    c2 = a * half_; a *= 1.0 - half_; ownC = 1.0;
}
`;

/* Folded silk: cloth in slow waves, lit from the side. */
export const SILK_FIELD = `
float cloth(vec2 q) {
    float T = 0.05 * t * kp[4]; q += kp[2] * 0.55 * vec2(noise(q * 0.9 + T) - 0.5, noise(q * 0.8 + 7.0 - T) - 0.5) * 2.0;
    float v = q.x * 0.55 + q.y + 0.35 * sin(q.x * 0.9 + 2.0 * T);
    return 0.62 * sin(v * 2.1 + 1.3 * sin(q.x * 0.7 + T)) + 0.26 * sin(v * 5.3 + 2.0 * noise(q * 0.7) * 3.0 + T) + 0.10 * kp[3] * sin(v * 12.0 + 7.0 * noise(q * 0.9 + 3.0));
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float sc = 1.6 * kp[0] / ref.y, e = 2.0 * sc; vec2 q = rot(radians(kp[1])) * (rp - 0.5 * ref) * sc + 20.0;
    float h = cloth(q), hx = (cloth(q + vec2(e, 0.0)) - h) / e, hy = (cloth(q + vec2(0.0, e)) - h) / e;
    vec3 nn = normalize(vec3(-hx, -hy, 2.0)), li = normalize(vec3(-0.45, -0.65, 0.62)); float df = clamp(dot(nn, li), 0.0, 1.0), sp = pow(clamp(dot(nn, normalize(li + vec3(0.0, 0.0, 1.0))), 0.0, 1.0), 26.0);
    float big = 0.55 + 0.75 * fbm(rp / ref.y * 1.1 + 0.01 * t);
    g = (0.02 + 0.62 * df * df + 0.42 * kp[5] * sp) * big; a = clamp(smoothstep(peak - 0.45, peak + 0.35, df) * big + 0.4 * sp, 0.0, 1.0); hot = 0.40 * kp[5] * sp * sp * big; ink = 0.75 * smoothstep(0.45, 0.05, df);
}
`;

/* Stained glass: pieces of glass between dark lead, with light behind. */
export const MOSAIC_FIELD = `
vec2 seed(vec2 id) { return 0.5 + 0.36 * kp[1] * sin(0.15 * t * kp[5] + 6.28318 * vec2(h3(id + 0.2), h3(id + 5.2))); }
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float n = kp[0], u = n / ref.y; vec2 q = rp / ref.y * n, c = floor(q), f = fract(q), mr = vec2(0.0), mg = vec2(0.0); float md = 9.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 k = vec2(float(i), float(j)), r = k + seed(c + k) - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = k; } }
    float ed = 9.0; for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec2 k = mg + vec2(float(i), float(j)), r = k + seed(c + k) - f; if (dot(mr - r, mr - r) > 0.00001) ed = min(ed, dot(0.5 * (mr + r), normalize(r - mr))); }
    vec2 id = c + mg; float h = h3(id + 1.7), h2 = h3(id + 9.1), wd = ref.x / ref.y; vec2 lp = vec2(wd * (0.5 + 0.38 * sin(0.05 * t * kp[5] + 0.8)), 0.42 + 0.22 * cos(0.04 * t * kp[5]));
    float li = exp(-length(rp / ref.y - lp) * 1.5) * kp[3] + 0.16, lead = 1.0 - smoothstep(kp[2] - 0.7 * u, kp[2] + 0.7 * u, ed), gl = 0.75 + 0.35 * fbm(q * vec2(1.5, 5.0) + 9.0 * h) - 0.15 * exp(-(ed - kp[2]) / 0.05);
    g = (0.08 + 0.90 * li * (0.25 + 0.75 * h) * gl); a = clamp(smoothstep(peak - 0.55, peak + 0.35, h2 * 0.7 + 0.35 * li) * (0.45 + 0.8 * li), 0.0, 1.0); hot = 0.45 * smoothstep(0.55, 1.1, li * gl) * step(0.55, h);
    float rim = exp(-pow2((ed - kp[2] - 0.012) / 0.012)) * li * kp[4]; g += 0.35 * rim; hot = max(hot, 0.3 * rim);
    g = mix(g, 0.03, lead); a *= 1.0 - lead; hot *= 1.0 - lead; ink = 0.90 * lead;
}
`;

/* Soft lights: round lights out of focus. */
export const BOKEH_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q = rp / ref.y; float u = 1.0 / ref.y, hz = fbm(q * 1.3 + 0.01 * t); g = 0.03 + 0.12 * hz * hz; a = 0.35 * hz; ink = 0.30 * (1.0 - hz);
    for (int L = 0; L < 3; L++) {
        float f = float(L), n = 2.2 + 1.7 * f; vec2 s = q * n + vec2(0.03 * t * kp[3] * (1.0 - 0.3 * f) + 5.1 * f, 3.3 * f - 0.012 * t * kp[3]), c = floor(s), r = fract(s);
        for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
            vec2 k = vec2(float(i), float(j)), id = mod(c + k, 251.0); float h = h3(id + 21.0 * f + 0.9), h2 = h3(id + 4.4); if (h > kp[0] * 0.62) continue;
            float R = 0.42 * kp[1] * (0.45 + 0.55 * h2), d = length(r - k - 0.2 - 0.6 * vec2(hash(id + 2.2), hash(id + 6.6))), sf = mix(1.5 * n * u, 0.7 * R, kp[2]), in_ = 1.0 - smoothstep(R - sf, R + 0.3 * sf, d);
            float br = (0.25 + 0.75 * hash(id + 12.2)) * (0.75 + 0.25 * sin(t * 0.4 * kp[3] + 50.0 * h)), rim = smoothstep(0.70 * R, R, d) * in_ * (1.0 - kp[2]);
            g += in_ * br * (0.50 + 0.45 * rim) * kp[4]; a = max(a, in_ * (0.45 + 0.55 * h2)); hot += 0.20 * in_ * br * br * kp[4];
        }
    }
    hot = min(hot, 0.6); a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

/* Dot wave: a floor of points that rises and sinks. */
export const DOTWAVE_FIELD = `
float swell(vec2 p) { float T = 0.55 * t * kp[4]; return 0.5 * sin(p.x * 0.75 * kp[3] + T) + 0.36 * sin(p.y * 0.95 * kp[3] - 0.8 * T + 0.5 * p.x * kp[3]) + 0.20 * sin((p.x - p.y) * 1.6 * kp[3] + 1.3 * T); }
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / ref.y, wd = ref.x / ref.y, x = rp.x / ref.y - 0.5 * wd, y = rp.y / ref.y - kp[0]; g = 0.03; a = 0.0; float far_ = exp(-abs(y) * 9.0); g += 0.10 * far_; a += 0.25 * far_;
    float st = 0.24 / kp[1];
    for (int i = 0; i < 46; i++) {
        float z = 0.80 + st * 1.0 * float(i) * (1.0 + 0.020 * float(i)), s = 0.62 / z, X = x / s, cx = (floor(X / st) + 0.5) * st; if (s < 0.03) break;
        float flat_ = s * 0.95; if (abs(y - flat_ ) > s * 0.62 * kp[2] + 0.02) continue;
        for (int k = 0; k < 2; k++) {
            float xx = cx + (k == 0 ? 0.0 : (X > cx ? st : -st)), h = swell(vec2(xx, z * 1.6)); vec2 d = vec2(x - xx * s, y - flat_ + 0.55 * kp[2] * h * s);
            float R = max(0.017 * kp[5] * s, 0.55 * u), c = 1.0 - smoothstep(R - 0.7 * u, R + 0.7 * u, length(d)), li = smoothstep(-0.7, 0.9, h), fade_ = smoothstep(0.04, 0.20, s);
            g += c * fade_ * (0.25 + 0.80 * li); a = max(a, c * smoothstep(peak - 0.5, peak + 0.3, li)); hot = max(hot, 0.55 * c * smoothstep(0.75, 1.0, li));
        }
    }
    ink = 0.30 * (1.0 - clamp(g, 0.0, 1.0));
}
`;

/* ---- Added in version 1.2.0 ---- */
/* Fine lines that make a rosette, as on a banknote. */
export const GUILLOCHE_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q = obj(rp, kp[0], kp[1], 0.0) / max(kp[2], 0.05); float r = length(q), an = atan(q.y, q.x), u = 1.0 / (unit() * max(kp[2], 0.05)), T = 0.06 * t * kp[7], n = floor(kp[4] + 0.5), w = 0.55 * u * max(1.0, ref.y / 1000.0);
    float hz = exp(-r * 1.8); g = 0.03 + 0.10 * hz; a = 0.4 * hz; ink = 0.30 * (1.0 - hz); hot = 0.0; float s = 0.0, c = 0.0, h = 0.0;
    if (r < 1.02) for (int i = 0; i < 40; i++) {
        float fi = float(i); if (fi >= kp[3]) break;
        float ph = 6.28318 * fi / kp[3], m1 = 0.20 * kp[5], a1 = n * an + ph + T * 3.0, r1 = 0.68 + m1 * sin(a1), d1 = abs(r - r1) / sqrt(1.0 + pow2(m1 * n * cos(a1) / max(r, 0.05)));
        float n2 = n + 4.0, m2 = 0.135 * kp[5], a2 = -n2 * an + ph - T * 4.0, r2 = 0.30 + m2 * sin(a2), d2 = abs(r - r2) / sqrt(1.0 + pow2(m2 * n2 * cos(a2) / max(r, 0.05)));
        float l1 = 1.0 - smoothstep(w, w + 1.3 * u, d1), l2 = mod(fi, 3.0) > 0.5 ? 0.0 : 1.0 - smoothstep(w, w + 1.3 * u, d2), wave_ = 0.5 + 0.5 * sin(ph + 2.0 * an + 5.0 * T); s += l1 * (0.35 + 0.65 * wave_) + 0.9 * l2; c = max(c, max(l1 * wave_, 0.75 * l2)); h = max(h, l1 * smoothstep(0.85, 1.0, wave_));
    }
    g += 0.62 * (1.0 - exp(-1.1 * s * kp[6])); a = max(a, c); hot = 0.45 * h; ink *= 1.0 - clamp(s, 0.0, 1.0);
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

/* Tiles with two quarter circles each. Together they make endless paths. */
export const PATHS_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float n = kp[0], u = n / ref.y, T = t * kp[4]; vec2 q = rot(radians(kp[5])) * (rp - 0.5 * ref) / ref.y * n + vec2(40.0) + 0.02 * T * vec2(1.0, 0.6), c = floor(q), f = fract(q), id = mod(c, 250.0);
    float flip = step(0.5, h3(id + 0.4)), par = mod(id.x + id.y, 2.0); if (flip > 0.5) f.x = 1.0 - f.x;
    float l1 = length(f), l2 = length(1.0 - f), near_ = step(l1, l2), d = near_ > 0.5 ? l1 - 0.5 : l2 - 0.5; vec2 e = near_ > 0.5 ? f : 1.0 - f; float s = atan(e.y, e.x) / 1.570796, dr = abs(par - flip) * 2.0 - 1.0; if (dr < 0.0) s = 1.0 - s;
    float W = 0.5 * kp[1] * 0.62, x = d / W, in_p = smoothstep(W + u, W - u, abs(d)), rn = sqrt(max(1.0 - x * x, 0.0));
    // Both sides of a path stay the same side from tile to tile.
    float big = fbv(rp / ref.y * 1.3 + 0.015 * T), lines = kp[2] < 0.5 ? 1.0 : 0.55 + 0.45 * smoothstep(0.12, 0.30, abs(fract((x * 0.5 + 0.5) * (kp[2] + 1.0)) - 0.5) / 1.0);
    float pl = kp[3] * exp(-pow2((fract(s - 0.30 * T) - 0.5) / 0.16)) * smoothstep(0.35, 0.75, big) * exp(-x * x * 3.0);
    float sh = exp(-max(abs(d) - W, 0.0) / 0.07); g = 0.05 + 0.05 * big; a = 0.15 * big; ink = 0.35 + 0.45 * sh;
    float br = (0.14 + 0.46 * rn) * lines * (0.45 + 0.95 * big); g = mix(g, br + 0.6 * pl, in_p); a = mix(a, clamp(0.25 + 1.0 * big * rn + pl, 0.0, 1.0), in_p); hot = in_p * (0.30 * pow(rn, 14.0) * big + 0.55 * pl); ink = mix(ink, 0.25 * (1.0 - rn), in_p);
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

/* Flower of life (Sacred geometry): overlapping luminous harmonic circles
 * breathing with radial energy waves. */
export const SACRED_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q = obj(rp, kp[0], kp[1], 0.0);
    float sc = kp[2], u = sc / unit();
    float T = t * kp[5];
    vec2 p = q * sc;
    float R = 1.0, w = 0.018 * kp[4] + u;
    // Hexagonal lattice of overlapping unit-radius circles (true Flower of Life).
    vec2 basis = vec2(1.0, 1.7320508), halfB = 0.5 * basis;
    vec2 A = mod(p, basis) - halfB, B = mod(p - halfB, basis) - halfB;
    vec2 nearC = dot(A, A) < dot(B, B) ? p - A : p - B;
    float minD = 9.0, ringSum = 0.0;
    for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
        vec2 off = vec2(float(i) + 0.5 * float(j), float(j) * 0.8660254);
        vec2 cen = nearC + off;
        float dc = length(cen);
        if (dc > kp[3]) continue;
        float d = abs(length(p - cen) - R);
        minD = min(minD, d);
        ringSum += 1.0 - smoothstep(w * 0.5, w * 0.5 + 1.3 * u, d);
    }
    float rad = length(p);
    float outer = 1.0 - smoothstep(w * 0.8, w * 0.8 + 1.5 * u, abs(rad - (kp[3] + 0.5)));
    float wave = 0.45 + 0.55 * sin(rad * 2.2 - 1.1 * T);
    float mask = smoothstep(kp[3] + 1.2, kp[3] + 0.4, rad);
    float line = clamp(ringSum, 0.0, 1.5) * mask + outer;
    float glow = exp(-minD * 18.0) * 0.35 * kp[6] * mask * (0.45 + 0.55 * wave);

    g = 0.025 + 0.65 * line * (0.45 + 0.55 * wave) + glow;
    a = clamp((0.88 * line + glow * 1.5) * (0.55 + 0.45 * wave), 0.0, 1.0);
    hot = clamp(0.55 * smoothstep(0.95, 1.5, ringSum) * wave + 0.30 * outer, 0.0, 1.0);
    ink = 0.45 * (1.0 - clamp(line + glow, 0.0, 1.0));
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

/* Optical wave (Op-art): mesmerizing undulating parallel ribbons inspired by
 * kinetic op-art with silky 3D cylinder shading. */
export const OPART_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / ref.y;
    vec2 q = rot(radians(kp[3])) * (rp - 0.5 * ref) / ref.y;
    float T = t * kp[4] * 0.12;
    // Undulating optical phase displacement.
    float bend = 0.16 * kp[1] * sin(q.x * 3.8 * kp[2] + T * 0.45) * cos(q.y * 2.4 * kp[2] - T * 0.32)
        + 0.08 * kp[1] * sin((q.x * 2.1 - q.y * 3.2) * kp[2] + T * 0.6);
    float v = (q.y + bend) * kp[0];
    float f = fract(v) - 0.5;
    float id = floor(v);
    float slope = abs(0.16 * kp[1] * 2.4 * kp[2] * sin(q.x * 3.8 * kp[2] + T * 0.45));
    float edge = smoothstep(0.02 + u * kp[0] * (1.0 + slope), 0.0, abs(abs(f) - 0.25));
    float stripe = smoothstep(0.25 + u * kp[0], 0.25 - u * kp[0], abs(f));
    // Smooth cylindrical lighting over the undulating crest.
    float shade = 0.55 + 0.45 * cos(q.x * 3.8 * kp[2] + T * 0.45);
    float cyl = mix(1.0, 0.45 + 0.65 * shade, kp[5]);
    float alt = mod(id, 2.0);
    g = mix(0.06, 0.78 * cyl, stripe) + 0.22 * edge;
    a = clamp(stripe * mix(0.90, 0.28, alt) * cyl + 0.5 * edge, 0.0, 1.0);
    hot = 0.38 * stripe * smoothstep(0.75, 1.0, shade) * kp[5];
    ink = (1.0 - stripe) * 0.72 * mix(1.0, 1.2 - 0.5 * shade, kp[5]);
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

/* Iridescent scales: overlapping curved scalloped scales catching shifting
 * diagonal light with crisp rim highlights. */
export const SCALES_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float sc = kp[0], u = sc / ref.y;
    vec2 q = rot(radians(kp[5])) * (rp - 0.5 * ref) / ref.y * sc;
    float T = t * kp[2];
    // Offset overlapping semicircular scale tiles, front row overlapping back row.
    float bestH = 0.0, bestRim = 0.0, bestId = 0.0;
    float ov = mix(0.48, 0.68, kp[1]);
    vec2 rowStep = vec2(1.0, ov);
    float baseRow = floor(q.y / ov);
    for (int r = -1; r <= 1; r++) {
        float ry = baseRow + float(r);
        float shift = 0.5 * mod(ry, 2.0);
        float cx = floor(q.x + shift) - shift + 0.5;
        vec2 o = vec2(q.x - cx, q.y - ry * ov);
        float d = length(o);
        if (d < 0.58) {
            float inS = smoothstep(0.54 + u, 0.54 - u, d);
            float dome = sqrt(max(1.0 - (d / 0.54) * (d / 0.54), 0.0));
            float rim = smoothstep(0.42, 0.52, d) * smoothstep(0.55, 0.53, d);
            float ridge = 0.92 + 0.08 * cos(atan(o.y, o.x) * 14.0);
            float idH = h3(vec2(mod(cx, 251.0), mod(ry, 251.0)));
            // Higher row (lower y on screen) layers cleanly over the row behind it.
            bestH = mix(bestH, dome * ridge * (0.75 + 0.25 * idH), inS);
            bestRim = mix(bestRim, rim, inS);
            bestId = mix(bestId, idH, inS);
        }
    }
    vec2 sp = (rp - 0.5 * ref) / ref.y;
    float wave = 0.45 + 0.55 * sin(sp.x * 2.8 + sp.y * 2.1 - 0.45 * T + bestId * 1.4);
    float lit = mix(0.35, bestH, kp[4]) * (0.45 + 0.70 * wave);
    g = clamp(0.04 + 0.72 * lit + 0.48 * bestRim * kp[3] * (0.4 + 0.8 * wave), 0.0, 1.0);
    a = clamp((0.65 * wave + 0.55 * bestRim * kp[3]) * (0.35 + 0.65 * bestH), 0.0, 1.0);
    hot = clamp(0.55 * bestRim * kp[3] * wave + 0.22 * pow(bestH, 4.0) * wave, 0.0, 1.0);
    ink = 0.68 * (1.0 - smoothstep(0.05, 0.65, bestH));
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;
