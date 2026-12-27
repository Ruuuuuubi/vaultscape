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

/* Great wave (Ukiyo-e woodblock): rhythmic layered stylized curling swells with
 * crisp woodblock outlines, foam scallops and a distant cone peak. */
export const WOODBLOCK_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / ref.y, wd = ref.x / ref.y;
    vec2 q = rp / ref.y;
    float T = t * kp[5] * 0.45;
    // Warm cream woodblock sky + a distant mountain.
    g = 0.08 + 0.24 * smoothstep(0.8, 0.0, q.y);
    a = 0.16 * smoothstep(0.5, 0.0, q.y);
    ink = 0.20 * smoothstep(0.0, 0.6, q.y);
    hot = 0.0;
    if (kp[4] > 0.01) {
        float px0 = q.x - 0.72 * wd;
        float mt = 0.54 - 0.24 * kp[4] * exp(-abs(px0) * 5.2);
        float inMt = smoothstep(-u, u, q.y - mt);
        float snow = smoothstep(mt + 0.065 * kp[4], mt + 0.025 * kp[4], q.y + 0.018 * sin(px0 * 48.0));
        g = mix(g, mix(0.20, 0.88, snow), inMt);
        a = mix(a, mix(0.75, 0.15, snow), inMt);
        hot = mix(hot, 0.35 * snow, inMt);
        ink = mix(ink, 0.55 * (1.0 - snow), inMt);
    }

    // Layered curling ukiyo-e ocean wave bands from back to front.
    float N = floor(kp[0] + 0.5);
    float lw0 = 0.0028 * kp[3];
    for (int i = 0; i < 8; i++) {
        float fi = float(i); if (fi >= N) break;
        float f = N > 1.5 ? fi / (N - 1.0) : 1.0;
        float baseY = mix(0.46, 0.94, f);
        float amp = mix(0.045, 0.11, f);
        float freq = mix(5.5, 2.8, f);
        float ph = q.x * freq + T * mix(0.28, 0.65, f) * (mod(fi, 2.0) < 0.5 ? 1.0 : -1.0) + fi * 2.1;
        // Asymmetric steep curling wave profile (skewed trochoid).
        float crest = sin(ph + 0.48 * kp[1] * sin(ph));
        float waveY = baseY - amp * crest;
        float dy = q.y - waveY;
        float inW = smoothstep(-u, u, dy);
        if (inW <= 0.0) continue;
        // Woodblock contour lines running parallel to the wave surface.
        float stripe = 0.5 + 0.5 * cos(dy * mix(160.0, 95.0, f) + 1.4 * sin(ph));
        float line = smoothstep(0.82, 0.96, stripe) * smoothstep(0.18, 0.0, dy);
        // Scalloped foam crest at top edge of each wave.
        float scallop = 0.014 * kp[2] * (0.5 + 0.5 * sin(q.x * mix(48.0, 26.0, f) + ph * 2.0)) * smoothstep(-0.2, 0.9, crest);
        float foam = smoothstep(scallop + 0.012 + u, scallop + 0.002, dy) * step(0.0, dy) * kp[2];
        float outline = smoothstep(lw0 + u, lw0 * 0.4, abs(dy));
        float bodyTone = mix(0.32, 0.18, f) + 0.25 * line;
        g = mix(g, mix(bodyTone, 0.92, foam), inW);
        a = mix(a, mix(0.82 - 0.15 * f, 0.18, foam), inW);
        hot = mix(hot, 0.45 * foam, inW);
        ink = mix(ink, 0.40 * (1.0 - foam) * (1.0 - line), inW);
        // Crisp dark woodblock keyline.
        g = mix(g, 0.05, outline); a *= 1.0 - outline; hot *= 1.0 - outline; ink = mix(ink, 0.88, outline);
    }
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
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

