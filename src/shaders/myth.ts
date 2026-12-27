/* Signs, gates and rings in the sky. */

export const MYTH_SHADERS: Record<string, string> = {
    /* Cartographer's sea: vintage nautical chart with an ornate 8-point compass
     * rose, radiating rhumb lines, organic island coastlines, and sea contours. */
    ancientmap: `
void field(vec2 rp, vec2 p, float px, out float g, out float a) {
    float u = 1.0 / unit(), w = lw();
    vec2 q = obj(rp, kp[0], kp[1], 0.0);
    float r = length(q), ang = atan(q.y, q.x + 1e-6);
    float tm = t;
    // Subtle organic archipelago elevation map
    vec2 mp = obj(rp, 0.5, 0.5, 0.0) * (2.6 + kp[5] * 2.0) + vec2(tm * 0.008, -tm * 0.005);
    float h = fbv(mp + 0.35 * vec2(fbv(mp + 3.1), fbv(mp + 8.7)));
    float seaLevel = 0.58 - kp[2] * 0.24;
    float land = smoothstep(seaLevel - 0.015, seaLevel + 0.015, h);
    float coast = exp(-abs(h - seaLevel) * 75.0);
    // Concentric coastal bathymetry wave lines offshore
    float shoreDist = max(0.0, seaLevel - h);
    float waves = (1.0 - land) * exp(-shoreDist * 14.0) * pow(0.5 + 0.5 * cos(shoreDist * 140.0 - tm * 0.25), 5.0) * kp[4];
    // Radiating nautical rhumb lines (16 directions) from the compass rose
    float rhumb = 0.0;
    if (kp[3] > 0.02) {
        float ra = abs(fract((ang + 3.141593) / 6.283185 * 16.0 + 0.5) - 0.5) * 6.283185 / 16.0 * r;
        rhumb = ln(ra / u, w * 0.8) * smoothstep(0.05, 0.14, r) * kp[3] * 0.55;
    }
    // Ornate 8-point compass rose + concentric degree rings
    float rose = 0.0;
    float rRing = ln((r - 0.14) / u, w * 1.1) + ln((r - 0.115) / u, w * 0.75) * 0.7;
    // Cardinal 4-point star + intercardinal 4-point star
    float a4 = abs(fract((ang + 3.141593) / 1.570796 + 0.5) - 0.5) * 1.570796;
    float starMain = 1.0 - smoothstep(0.006, 0.012, r * sin(a4) - max(0.0, (0.14 - r) * 0.24));
    starMain *= step(r, 0.142);
    float a8 = abs(fract((ang + 3.141593 + 0.785398) / 1.570796 + 0.5) - 0.5) * 1.570796;
    float starSub = 1.0 - smoothstep(0.005, 0.010, r * sin(a8) - max(0.0, (0.095 - r) * 0.20));
    starSub *= step(r, 0.097);
    // Degree ticks around compass rim
    float ticks = step(0.115, r) * step(r, 0.14) * (1.0 - smoothstep(0.002, 0.004, abs(fract(ang / 6.283185 * 36.0 + 0.5) - 0.5) * 0.024));
    rose = clamp(rRing + starMain * 0.85 + starSub * 0.55 + ticks * 0.5, 0.0, 1.2);
    // Fine latitude/longitude graticule
    vec2 gr = abs(fract(obj(rp, 0.5, 0.5, 0.0) * 5.0 + 0.5) - 0.5) / 5.0;
    float grid = max(ln(gr.x / u, w * 0.7), ln(gr.y / u, w * 0.7)) * 0.24 * kp[3];
    float paper = 0.06 + 0.06 * fbv(obj(rp, 0.5, 0.5, 0.0) * 14.0);
    g = clamp(paper + land * 0.22 + coast * 0.72 + waves * 0.45 + rhumb + grid + rose * 0.82, 0.0, 1.0);
    a = clamp(coast * 0.85 + waves * 0.7 + rhumb * 0.9 + rose * 0.95, 0.0, 1.0);
    c2 = clamp(land * 0.55 + starMain * 0.85, 0.0, 1.0);
    hot = clamp((rose * 0.55 + coast * 0.42) * 0.85, 0.0, 1.0);
    ink = clamp(land * 0.22 * (1.0 - coast), 0.0, 0.35);
    wh = 0.74;
}`,
};
