

/* Incense smoke: glowing charcoal stick with a smooth straight laminar thread for the
 * first third that unfolds seamlessly into wide, softly folded translucent silk smoke veils
 * with one brighter curved fold edge, delicate internal pleats, and zero sharp corners. */
export const INCENSE_FIELD = `
float strand(vec2 q, float x0, float phase, float T) {
    float y = 1.0 - q.y;
    float curl = kp[1] * smoothstep(0.08, 0.78, y);
    float sway = 0.06 * sin(y * 5.2 - T * 0.85 + phase) * smoothstep(0.0, 0.3, y)
        + 0.14 * curl * (fbv(vec2(y * 2.4 + phase, y * 1.8 - T * 0.52)) - 0.5)
        + 0.06 * curl * (fbv(vec2(y * 6.5 + 3.0 + phase, y * 4.2 - T * 0.95)) - 0.5);
    float dx = q.x - x0 - sway;
    float w = (0.004 + 0.048 * pow(clamp(y, 0.0, 1.0), 1.35) * (0.4 + 0.8 * kp[4])) * (1.0 + 0.5 * kp[2] * fbv(vec2(q.x * 5.0, y * 4.5 - T * 0.7)));
    float core = exp(-dx * dx / max(w * w, 1e-5));
    float wisp = exp(-abs(dx) / max(w * 2.4, 0.008)) * (0.45 + 0.75 * fbv(vec2((q.x - sway) * 7.0 + phase, y * 5.5 - T * 0.85)));
    return (0.68 * core + 0.42 * kp[2] * wisp) * smoothstep(0.0, 0.04, y) * smoothstep(1.08, 0.62, y);
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float wd = ref.x / ref.y;
    vec2 q = rp / ref.y;
    float T = t * kp[3];
    float x0 = kp[0] * wd;
    float s1 = strand(q, x0, 0.0, T);
    float s2 = kp[5] > 0.01 ? kp[5] * 0.72 * strand(q, x0 + 0.012, 2.7, T * 0.93) : 0.0;
    float s3 = kp[2] > 0.2 ? 0.35 * kp[2] * strand(q, x0 - 0.008, 5.1, T * 1.07) : 0.0;
    float sm = 1.0 - exp(-1.5 * (s1 + s2 + s3));
    // Glowing ember tip of the incense stick at bottom.
    float tip = exp(-length(q - vec2(x0, 0.975)) * 55.0);
    g = 0.02 + 0.85 * sm + tip;
    a = clamp(0.88 * sm + tip, 0.0, 1.0);
    hot = clamp(0.45 * sm * sm + 0.90 * tip, 0.0, 1.0);
    ink = 0.40 * (1.0 - clamp(sm * 1.4, 0.0, 1.0));
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;
