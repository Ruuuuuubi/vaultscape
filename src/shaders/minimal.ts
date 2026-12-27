/* Quiet styles with few shapes. */

export const MINIMAL_SHADERS: Record<string, string> = {
    /* Luminous ribbon: sweeping 3D translucent silk/glass ribbons gliding across
     * clean negative space with crisp specular edge highlights. */
    silkribbon: `
void field(vec2 rp, vec2 p, float px, out float g, out float a) {
    vec2 uv = rp / max(ref, vec2(1.0));
    vec2 q = rot(radians(kp[4])) * vec2((uv.x - 0.5) * ref.x / max(ref.y, 1.0), 0.5 - uv.y);
    float tm = t * kp[2] * 0.55;
    float acc = 0.0, edge = 0.0, sec = 0.0;
    float nr = 2.0 + floor(kp[0] * 3.0);
    for (int i = 0; i < 5; i++) {
        if (float(i) >= nr) break;
        float fi = float(i), k = (fi + 0.5) / nr - 0.5;
        float wave = k * 0.42 + kp[1] * 0.20 * sin(q.x * (1.8 + fi * 0.35) + tm * (0.28 - 0.03 * fi) + fi * 1.4)
                   + kp[1] * 0.09 * cos(q.x * 3.1 - tm * 0.21 + fi * 2.2);
        float w = (0.09 + 0.05 * sin(q.x * 1.6 + tm * 0.25 + fi)) * kp[5];
        float d = q.y - wave;
        // Asymmetric silk fold shading (bright top crest fading smoothly underneath)
        float band = exp(-pow2(d / max(w, 0.02)));
        float fold = smoothstep(-w * 1.1, w * 0.85, d) * band;
        float crest = exp(-pow2((d - w * 0.45) / max(w * 0.16, 0.006)));
        acc += fold * (0.42 + 0.18 * (1.0 - abs(k)));
        edge += crest * 0.65 * kp[3];
        sec += fold * (0.5 + 0.5 * sin(fi * 2.1 + q.x * 1.2));
    }
    g = clamp(0.05 + acc * 0.72 + edge * 0.65, 0.0, 1.0);
    a = clamp(acc * 0.88 + edge * 0.85, 0.0, 1.0);
    c2 = clamp(sec * 0.85, 0.0, 1.0);
    hot = clamp(edge * 0.78 * kp[3], 0.0, 1.0);
    wh = 0.80;
}`,

    /* Contour veil: ultra-delicate layered gossamer silk topography waves with
     * hairline luminous ridge crests, effortless elegance behind dense text. */
    monochrome: `
void field(vec2 rp, vec2 p, float px, out float g, out float a) {
    float u = 1.0 / unit(), w = lw();
    vec2 uv = rp / max(ref, vec2(1.0));
    vec2 q = rot(radians(kp[5])) * vec2((uv.x - 0.5) * ref.x / max(ref.y, 1.0), 0.5 - uv.y);
    float tm = t * kp[3] * 0.5;
    float veil = 0.0, crest = 0.0, sec = 0.0;
    float nl = 4.0 + floor(kp[0] * 6.0);
    for (int i = 0; i < 10; i++) {
        if (float(i) >= nl) break;
        float fi = float(i), k = fi / max(nl - 1.0, 1.0);
        float baseY = (kp[4] - 0.5) * 0.4 + (k - 0.5) * 0.72;
        float sc = kp[1] * (1.4 + 0.25 * fi);
        float yOff = 0.095 * sin(q.x * sc + tm * (0.20 + 0.03 * fi) + fi * 1.15)
                   + 0.045 * cos(q.x * sc * 1.9 - tm * 0.14 + fi * 2.3);
        float d = q.y - (baseY + yOff);
        // Translucent silk curtain dropping smoothly beneath each razor-thin crest
        float fill = smoothstep(0.008, -0.01, d) * exp(max(d, -0.45) * 7.5) * (0.24 - 0.08 * k);
        float line = ln(d / u, w * 1.05) * (0.55 + 0.45 * (1.0 - k));
        veil += fill;
        crest = max(crest, line);
        sec += (fill + line * 0.4) * k;
    }
    g = clamp(0.05 + veil * 0.85 + crest * 0.78 * kp[2], 0.0, 1.0);
    a = clamp(veil * 0.75 + crest * 0.92, 0.0, 1.0);
    c2 = clamp(sec * 0.8, 0.0, 1.0);
    hot = clamp(crest * 0.65 * kp[2], 0.0, 1.0);
    wh = 0.78;
}`,

    /* Solar arc: pure sculptural minimalist crescent light arc casting an
     * ultra-clean directional volumetric halo against serene space. */
    eclipsearc: `
void field(vec2 rp, vec2 p, float px, out float g, out float a) {
    float u = 1.0 / unit(), w = lw();
    vec2 q = obj(rp, kp[0], kp[1], 0.0);
    float tm = t * kp[5];
    float rad = kp[2] * 0.42;
    float r = length(q);
    float ang = atan(q.y, q.x + 1e-6) - tm * 0.18;
    // Angular crescent brightness envelope around the ring
    float arcEnv = pow(clamp(0.5 + 0.5 * cos(ang), 0.0, 1.0), mix(3.2, 0.55, kp[3]));
    float rimD = abs(r - rad);
    float sharpArc = ln(rimD / u, w * 1.7) * arcEnv;
    // Clean directional halo radiating outward from the lit side of the arc
    float outGlow = exp(-max(0.0, r - rad) / (0.10 + 0.24 * kp[4])) * smoothstep(rad - 0.04, rad + 0.01, r) * arcEnv;
    float inSoft = exp(-abs(r - rad) / (0.04 + 0.08 * kp[4])) * arcEnv * 0.55;
    // Subtle dark disc interior for crisp sculptural contrast
    float innerDisc = 1.0 - smoothstep(rad - 0.008, rad + 0.008, r);
    g = clamp(0.04 + outGlow * 0.62 + inSoft * 0.55 + sharpArc * 0.92, 0.0, 1.0);
    a = clamp(outGlow * 0.92 + inSoft * 0.85 + sharpArc * 0.95, 0.0, 1.0);
    c2 = clamp(outGlow * (0.5 + 0.5 * sin(ang * 2.0)) * 0.75, 0.0, 1.0);
    hot = clamp((sharpArc * 0.95 + exp(-rimD * 45.0) * arcEnv * 0.75) * kp[4], 0.0, 1.0);
    ink = clamp(innerDisc * 0.52 * (1.0 - sharpArc), 0.0, 0.6);
    wh = 0.86;
}`,

    /* Matrix pulse: crisp minimalist architectural dot-matrix LED grid displaying
     * smooth organic travelling waves and breathing constellation pulses. */
    dotmatrix: `
void field(vec2 rp, vec2 p, float px, out float g, out float a) {
    vec2 uv = rp / max(ref, vec2(1.0));
    vec2 q = vec2((uv.x - 0.5) * ref.x / max(ref.y, 1.0), 0.5 - uv.y);
    float tm = t * kp[2] * 0.5;
    float pitch = 18.0 + floor(kp[0] * 34.0);
    vec2 gp = q * pitch;
    vec2 id = floor(gp), f = fract(gp) - 0.5;
    vec2 cellP = (id + 0.5) / pitch;
    // Smooth concentric + diagonal breathing field sampled per discrete dot
    float r1 = length(cellP - vec2(-0.22 * sin(tm * 0.25), 0.14 * cos(tm * 0.21)));
    float r2 = length(cellP - vec2(0.28 * cos(tm * 0.19), -0.18 * sin(tm * 0.27)));
    float w1 = 0.5 + 0.5 * sin(r1 * (8.0 + kp[3] * 14.0) - tm * 1.15);
    float w2 = 0.5 + 0.5 * sin(r2 * (7.0 + kp[3] * 11.0) - tm * 0.85 + 1.6);
    float lvl = pow(clamp(0.55 * w1 + 0.45 * w2, 0.0, 1.0), 1.0 + kp[4] * 2.4);
    // Occasional subtle blinking telemetry LED dots
    float h = hash(id + 3.7);
    float blink = step(1.0 - 0.03 * kp[5], h) * pow(0.5 + 0.5 * sin(tm * (0.6 + h) + h * 50.0), 4.0);
    float val = clamp(0.10 + lvl * 0.85 + blink * 0.65, 0.0, 1.0);
    float rad = kp[1] * (0.14 + 0.24 * val);
    float dotM = 1.0 - smoothstep(rad - 0.06, rad + 0.06, length(f));
    g = clamp(0.04 + dotM * (0.16 + 0.82 * val), 0.0, 1.0);
    a = clamp(dotM * (0.28 + 0.72 * smoothstep(0.35, 0.92, val)), 0.0, 1.0);
    c2 = clamp(dotM * smoothstep(0.55, 0.95, w2) * 0.78, 0.0, 1.0);
    hot = clamp(dotM * (smoothstep(0.75, 1.0, lvl) * 0.55 + blink * 0.85), 0.0, 1.0);
    wh = 0.82;
}`,
};
