/* Quiet styles with few shapes. */

export const MINIMAL_SHADERS: Record<string, string> = {
    /* Light ribbons: sculptural 3D turning satin ribbons with liquid charmeuse
     * specular folds, velvety shadowed undersides, hourglass twists and soft cast shadows. */
    silkribbon: `
void field(vec2 rp, vec2 p, float px, out float g, out float a) {
    float u = 1.0 / max(ref.y, 1.0), wd = ref.x / max(ref.y, 1.0);
    vec2 uv = rp / max(ref, vec2(1.0));
    vec2 q = rot(radians(kp[4])) * vec2((uv.x - 0.5) * wd, 0.5 - uv.y);
    float tm = t * kp[2] * 0.16;
    float lightPage = step(0.5, dot(base, vec3(0.3333)));
    // Compress horizontal phase on portrait phones so full 3D twists stay visible inside the frame.
    float xFit = mix(2.05, 1.0, smoothstep(0.45, 1.05, wd));
    float qx = q.x * xFit;

    // Directional studio softbox from upper-left + cool studio bounce from lower-right.
    vec3 L = normalize(vec3(-0.32, 0.66, 0.68));
    vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
    vec3 Lrim = normalize(vec3(0.46, -0.64, 0.61));
    vec3 Hrim = normalize(Lrim + vec3(0.0, 0.0, 1.0));

    // Quiet dark studio backdrop (pure crisp white on light pages).
    float sg = 0.018, sa = 0.0, sc2 = 0.0, sh = 0.0, sk = 0.22;

    // 1 to 4 graceful turning 3D ribbons rendered strictly back-to-front (zero interpenetration cuts).
    float nr = clamp(1.0 + floor(kp[0] * 3.1 + 0.5), 1.0, 4.0);
    float wScale = clamp(kp[5], 0.4, 1.8) * mix(0.84, 1.0, smoothstep(0.45, 1.0, wd));
    float amp = kp[1] * 0.155;

    for (int stepIdx = 3; stepIdx >= 0; stepIdx--) {
        float fi = float(stepIdx); if (fi >= nr) continue;
        float depthK = nr > 1.5 ? (fi / (nr - 1.0)) : 0.0;
        float k = depthK - 0.5;
        // Phase-locked spacing (2*pi / nr) guarantees ribbons never drift into all-dark alignment even after 12h.
        float slot = fi * (6.2831853 / nr);
        float ph1 = slot + 0.55;
        float ph2 = slot * 1.35 + 1.40;

        // Sweeping 3D centerline y(x) and exact analytical slope dy/dx.
        float freq1 = 1.56 + 0.16 * fi;
        float freq2 = 2.52 - 0.14 * fi;
        float a1 = qx * freq1 + tm * 0.34 + ph1;
        float a2 = qx * freq2 - tm * 0.22 + ph2;
        float yc = k * 0.42 + amp * (0.68 * sin(a1) + 0.32 * cos(a2));
        float dydx = xFit * amp * (0.68 * freq1 * cos(a1) - 0.32 * freq2 * sin(a2));
        float slopeCos = 1.0 / sqrt(1.0 + dydx * dydx);

        // Continuous 3D twist angle theta(x, t) permanently balanced across ribbons at every t.
        float twistFreq = 2.75 + 0.18 * fi;
        float theta = qx * twistFreq + 0.42 * sin(qx * 1.35 + tm * 0.20 + ph2) - tm * 0.28 + slot + 0.90;
        float cTh = cos(theta);
        float sTh = sin(theta);

        // Projected half-width perpendicular to the curved ribbon: pinches cleanly as cos(theta) -> 0.
        float fullW = (0.088 - 0.006 * fi) * wScale;
        float halfW = sqrt(pow2(fullW * cTh) + pow2(0.0034 * wScale));
        float dPerp = (q.y - yc) * slopeCos;
        float edgeD = abs(dPerp) - halfW;

        // Soft cast drop-shadow onto ribbons passing behind this one (darkens on both dark & light themes).
        float rearHit = smoothstep(0.025, 0.11, sg);
        float shadowCast = exp(-max(edgeD, 0.0) / (0.044 * wScale)) * smoothstep(0.13 * wScale, 0.0, edgeD) * 0.42 * rearHit;
        sg = mix(sg * (1.0 - shadowCast), min(sg + shadowCast * 0.11, 0.94), lightPage);
        sh *= 1.0 - shadowCast * (1.0 - lightPage);
        sk = min(sk + shadowCast * mix(0.28, 0.46, lightPage), 0.85);

        float mask = smoothstep(1.35 * u, -1.35 * u, edgeD);
        if (mask <= 0.001) continue;

        // Cross-section coordinate v in [-1, 1] across the silk fabric width.
        float v = clamp(dPerp / max(halfW, 1e-4), -1.0, 1.0);
        // Smooth front-vs-back transition through the narrow edge-on twist pinch.
        float frontSide = smoothstep(-0.14, 0.14, cTh);
        float flipSign = cTh >= 0.0 ? 1.0 : -1.0;

        // Sculpted curved silk cross-section normal (smooth liquid charmeuse arch, no corduroy stripes).
        float arch = 0.62 * v * (0.45 + 0.55 * abs(cTh)) + 0.08 * sin(v * 3.14159);
        vec3 N = normalize(vec3(-dydx * 0.36, -0.74 * sTh * flipSign + arch, 0.38 + 0.62 * abs(cTh)));

        // Liquid charmeuse silk lighting: broad satin glow + pearlescent specular fold roll + delicate hem.
        float diffFront = clamp(dot(N, L) * 0.58 + 0.42, 0.0, 1.0);
        float specSilk = pow(clamp(dot(N, H), 0.0, 1.0), 8.0) * (0.38 + 0.62 * kp[3]);
        float specPeak = pow(clamp(dot(N, H), 0.0, 1.0), 28.0) * kp[3];
        // Grazing Fresnel satin rim along curving turn-over edges.
        float fres = pow(1.0 - clamp(N.z, 0.0, 1.0), 2.0);
        // Clean narrow selvedge hem catching studio light along both borders of the silk.
        float hem = smoothstep(0.86, 0.992, abs(v)) * (0.42 + 0.58 * smoothstep(0.0, 0.38, abs(cTh)));
        // Barely perceptible parallel warp shimmer (purely longitudinal, zero diagonal striping).
        float silkMicro = 0.986 + 0.014 * sin(v * 34.0);
        // Gentle aerial depth so all ribbons stay clearly present without overcrowding the foreground hero.
        float zFade = mix(1.0, 0.82, depthK);

        // Lit front satin face: luminous pearlescent roll deepening cleanly to rich velvet toward the far hem.
        float litG = (0.20 + 0.36 * diffFront + 0.34 * specSilk + 0.28 * specPeak + 0.14 * fres + 0.12 * hem) * silkMicro * zFade;

        // Shadowed back face: unmistakably darker (~2.7:1 contrast) yet sculpted with velvety curved form & cool rim.
        float diffBack = clamp(dot(N, Lrim) * 0.58 + 0.42, 0.0, 1.0);
        float specBack = pow(clamp(dot(N, Hrim), 0.0, 1.0), 10.0) * (0.35 + 0.65 * kp[3]);
        float darkG = (0.115 + 0.155 * diffBack + 0.12 * specBack + 0.17 * fres + 0.11 * hem) * silkMicro * zFade;

        float rG = mix(darkG, litG, frontSide);
        float rA = mix(0.44 + 0.34 * diffBack + 0.24 * fres, 0.62 + 0.38 * diffFront, frontSide) * zFade;
        float rC2 = mix(0.76 * (0.45 + 0.55 * diffBack), 0.24 * fres, frontSide);
        float rHot = frontSide * (0.56 * specPeak + 0.22 * specSilk * diffFront + 0.14 * hem * kp[3]) * zFade
                   + (1.0 - frontSide) * (0.12 * fres + 0.09 * hem) * zFade;
        float rInk = mix(0.52 * (1.0 - 0.52 * diffBack - 0.34 * fres), 0.08 * (1.0 - diffFront), frontSide);

        sg = mix(sg, rG, mask);
        sa = mix(sa, rA, mask);
        sc2 = mix(sc2, rC2, mask);
        sh = mix(sh, rHot, mask);
        sk = mix(sk, rInk, mask);
    }

    g = clamp(sg, 0.0, 0.95);
    a = clamp(sa * mix(1.35, 0.6, peak), 0.0, 1.0);
    c2 = clamp(sc2, 0.0, 0.85);
    hot = clamp(sh, 0.0, 0.78);
    ink = clamp(sk, 0.0, 0.78);
    wh = 0.88;
}`,

    /* Thin waves: serene layered hairline wave contours with musical harmonic
     * swells and translucent vellum washes composited cleanly back-to-front. */
    monochrome: `
void field(vec2 rp, vec2 p, float px, out float g, out float a) {
    float u = 1.0 / max(ref.y, 1.0), wd = ref.x / max(ref.y, 1.0);
    float w = lw();
    vec2 uv = rp / max(ref, vec2(1.0));
    vec2 q = rot(radians(kp[5])) * vec2((uv.x - 0.5) * wd, 0.5 - uv.y);
    float tm = t * kp[3] * 0.14;
    // Compress horizontal phase on portrait phones so full graceful wave swells remain visible.
    float xFit = mix(2.15, 1.0, smoothstep(0.45, 1.05, wd));
    float qx = q.x * xFit;

    float nl = 4.0 + floor(kp[0] * 6.0);
    float sg = 0.020, sa = 0.0, sc2 = 0.0, sh = 0.0;

    // Back-to-front painter's order: distant upper horizons first, closer foreground waves in front.
    for (int i = 0; i < 10; i++) {
        float fi = float(i);
        if (fi >= nl) break;
        float k = fi / max(nl - 1.0, 1.0);   // 0 = farthest upper wave, 1 = nearest foreground wave
        float baseY = (0.5 - kp[4]) * 0.42 + (0.5 - k) * 0.66;

        // Flowing harmonic wave family: lyrical swells across every layer that breathe and gently converge.
        float sc1 = kp[1] * (2.55 + 0.15 * fi);
        float sc2f = kp[1] * (4.25 - 0.14 * fi);
        float sc3 = kp[1] * (1.35 + 0.10 * fi);
        float ph = fi * 0.78;
        float a1 = qx * sc1 + tm * 0.34 + ph;
        float a2 = qx * sc2f - tm * 0.22 + ph * 1.85 + 1.15;
        float a3 = qx * sc3 + tm * 0.14 - ph * 0.75 + 0.55;

        float amp1 = 0.068 * (0.90 + 0.18 * sin(fi * 1.15 + 0.5));
        float amp2 = 0.024 * (0.80 + 0.28 * cos(fi * 0.85));
        float amp3 = 0.036;
        float yWave = baseY + amp1 * sin(a1) + amp2 * cos(a2) + amp3 * sin(a3);
        float dydx = xFit * (amp1 * sc1 * cos(a1) - amp2 * sc2f * sin(a2) + amp3 * sc3 * cos(a3));
        float slopeCos = 1.0 / sqrt(1.0 + dydx * dydx);

        // Exact signed perpendicular distance (positive above crest, negative below into translucent wash).
        float d = q.y - yWave;
        float dPerp = d * slopeCos;

        // Clean translucent vellum wash strictly beneath every crest (zero upward bleed, zero muddy pooling).
        float below = smoothstep(0.5 * u, -2.0 * u, dPerp);
        float washDepth = 0.088 + 0.032 * k;
        float wash = below * exp(min(dPerp, 0.0) / washDepth);
        // Subtle veil opacity masks distant crossing crests slightly while painting a velvety under-edge mist.
        float veilMask = below * exp(min(dPerp, 0.0) / 0.16) * (0.36 + 0.16 * k);
        float washG = 0.028 + (0.20 + 0.14 * k) * pow(wash, 1.15);
        float washA = (0.52 + 0.34 * k) * pow(wash, 1.10);

        sg = mix(sg, max(sg * 0.52, washG), clamp(veilMask + wash * 0.74, 0.0, 0.90));
        sa = mix(sa, max(sa * 0.60, washA), clamp(veilMask + wash * 0.74, 0.0, 0.90));
        sc2 = mix(sc2, (0.20 + 0.65 * k) * wash, clamp(wash * 0.72, 0.0, 0.85));
        sh *= 1.0 - clamp(veilMask * 0.65, 0.0, 0.65);

        // Exact-width hairline crest: delicate in the distance, crisp and bright in front, catching upper-left light.
        float depthBr = mix(0.48, 0.98, pow(k, 0.82));
        float lineW = w * mix(0.84, 1.14, k);
        float crest = ln(dPerp / u, lineW) * depthBr;
        float litSlope = clamp(0.72 - 0.38 * dydx * slopeCos, 0.32, 1.0);
        float crestVal = crest * kp[2] * (0.76 + 0.24 * litSlope);

        sg = max(sg, crestVal * 0.90);
        sa = max(sa, crest * (0.74 + 0.26 * k));
        sc2 = mix(sc2, 0.18 + 0.64 * k, crest * 0.62);
        sh = max(sh, crestVal * 0.58 * litSlope);
    }

    g = clamp(sg, 0.0, 0.94);
    a = clamp(sa, 0.0, 1.0);
    c2 = clamp(sc2, 0.0, 0.85);
    hot = clamp(sh, 0.0, 0.66);
    wh = 0.82;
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
