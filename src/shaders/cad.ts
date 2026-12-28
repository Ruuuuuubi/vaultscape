/* Technical drawings and models. */

export const CAD_SHADERS: Record<string, string> = {
    /* Wireframe CAD: smoothly rotating 3D ray-marched / parametric wireframe
     * machined torus assembly with orthographic reticle & depth shading. */
    cadtorus: `
float torusD(vec3 p, vec2 t0) {
    vec2 q = vec2(length(p.xz) - t0.x, p.y);
    return length(q) - t0.y;
}
void field(vec2 rp, vec2 p, float px, out float g, out float a) {
    float u = 1.0 / unit(), w = lw();
    vec2 q = obj(rp, kp[0], kp[1], 0.0) / max(kp[2], 0.14);
    float tm = t * kp[4] * 0.5;
    // Faint engineering orthographic viewport reticle behind the CAD solid
    vec2 gr = abs(fract(obj(rp, 0.5, 0.5, 0.0) * 8.0 + 0.5) - 0.5) / 8.0;
    float grid = max(ln(gr.x / u, w * 0.6), ln(gr.y / u, w * 0.6)) * 0.18 * kp[5];
    float axis = max(ln(q.x / u * kp[2], w * 0.75), ln(q.y / u * kp[2], w * 0.75)) * 0.24 * kp[5];

    // A ring that turns. Four rays per pixel keep its lines and its outline smooth.
    float rx = 0.52 + 0.25 * sin(tm * 0.22), ry = tm * 0.28, R = 0.76, rTube = 0.27, hit = 0.0, wire = 0.0, shade = 0.0, fres = 0.0, lamps = 0.0;
    mat2 mX = rot(rx), mY = rot(ry); vec3 ro = vec3(0.0, 0.0, 3.15), Lv = normalize(vec3(0.45, 0.72, 0.52));
    float nu = floor(12.0 + kp[3] * 24.0), nv = floor(8.0 + kp[3] * 14.0), un = u / kp[2];
    if (length(q) < 1.0) for (int k = 0; k < 4; k++) {
        vec2 o = (vec2(k < 2 ? -0.25 : 0.25, (k == 0 || k == 2) ? -0.25 : 0.25)) * un; float dist = 1.9, ok = 0.0; vec3 rd = normalize(vec3((q + o) * 0.95, -1.85)), hp = vec3(0.0);
        for (int i = 0; i < 40; i++) {
            vec3 sp = ro + rd * dist; sp.yz = mX * sp.yz; sp.xz = mY * sp.xz; float d = torusD(sp, vec2(R, rTube));
            if (d < 0.0012) { ok = 1.0; hp = sp; break; }
            dist += d; if (dist > 4.6) break;
        }
        if (ok < 0.5) continue;
        // The way along the ring and round it, as real lengths. Lines on faces that turn away get thinner.
        float rad = length(hp.xz), uAng = atan(hp.z, hp.x + 1e-6) / 6.283185 * nu, vAng = atan(hp.y, rad - R + 1e-6) / 6.283185 * nv;
        float lu = abs(fract(uAng + 0.5) - 0.5) / nu * 6.283185 * rad, lv = abs(fract(vAng + 0.5) - 0.5) / nv * 6.283185 * rTube, wd2 = 0.0042 + 0.55 * un;
        vec2 cp = normalize(hp.xz) * R; vec3 n = normalize(hp - vec3(cp.x, 0.0, cp.y)); n.xz = rot(-ry) * n.xz; n.yz = rot(-rx) * n.yz;
        float fc = max(abs(dot(n, rd)), 0.0), fade = smoothstep(0.06, 0.40, fc); vec3 rr = reflect(rd, n);
        hit += 0.25; wire += 0.25 * fade * max(smoothstep(2.0 * wd2, 0.7 * wd2, lu), 0.80 * smoothstep(2.0 * wd2, 0.7 * wd2, lv));
        fres += 0.25 * pow(1.0 - fc, 3.0); shade += 0.25 * max(dot(n, Lv), 0.0); lamps += 0.25 * (exp(-pow2((rr.y - 0.75) / 0.16)) + 0.5 * exp(-pow2((rr.x + 0.80) / 0.10)));
    }
    // Outer concentric engineering dimension ring & degree ticks
    float dr = length(q), da = atan(q.y, q.x + 1e-6);
    float dimRing = ln((dr - 0.96) / u * kp[2], w * 0.85) * 0.42 * kp[5];
    float ticks = step(0.92, dr) * step(dr, 0.96) * (1.0 - smoothstep(0.004, 0.009, abs(fract(da / 6.283185 * 36.0 + 0.5) - 0.5) * 0.25)) * 0.55 * kp[5];

    float bg = (grid + axis + dimRing + ticks) * (1.0 - hit);
    g = clamp(0.04 + bg + 0.06 * hit + 0.34 * shade + 0.30 * lamps + 0.40 * wire * (0.45 + 0.75 * shade) + 0.35 * fres, 0.0, 1.0);
    a = clamp(bg * 0.8 + hit * 0.72 + 0.4 * wire, 0.0, 1.0);
    c2 = clamp(0.8 * fres + 0.35 * shade * hit, 0.0, 1.0);
    hot = clamp(0.55 * lamps * lamps + 0.30 * wire * shade, 0.0, 1.0);
    ink = clamp(hit * (1.0 - wire) * (1.0 - min(1.0, 2.2 * shade + fres)) * 0.75, 0.0, 0.8);
    wh = 0.82;
}`,

    /* Wind tunnel: exact Joukowski conformal-mapped cambered airfoil with true
     * Kutta-condition potential-flow smoke filaments, stagnation point and soft solid wing. */
    turbineflow: `
vec2 cmul(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
vec2 cdiv(vec2 a, vec2 b) { return vec2(a.x * b.x + a.y * b.y, a.y * b.x - a.x * b.y) / max(dot(b, b), 1e-6); }
void field(vec2 rp, vec2 p, float px, out float g, out float a) {
    float u = 1.0 / ref.y, wd = ref.x / ref.y;
    vec2 q = vec2((rp.x - 0.5 * ref.x) / ref.y, 0.5 - rp.y / ref.y);   // y up, origin at center
    float T = t * kp[2];

    // Gentle breathing angle-of-attack oscillation around user slider kp[1] (degrees).
    float aoa = radians(kp[1]) + 0.022 * sin(T * 0.14);
    // Scale wing so full chord, nose stagnation split & trailing wake breathe on desktop and phone.
    float sc = clamp(wd * 0.118, 0.068, 0.168);
    vec2 wingC = vec2(-0.045 * min(wd, 1.35), 0.012);
    // Transform screen pixel into airfoil chord frame (nose pitched up for positive aoa).
    vec2 z = rot(aoa) * ((q - wingC) / sc);

    // Joukowski circle parameters: c = 1.0 -> sharp trailing edge at z = (+2, 0).
    // mx = -0.108 gives ~14.5% thickness; my = +0.072 gives clean natural aerodynamic camber.
    vec2 z0 = vec2(-0.108, 0.072);
    float R = length(vec2(1.0, 0.0) - z0);
    float beta = atan(z0.y, 1.0 - z0.x);

    // Exact inverse Joukowski map: solve zeta^2 - z*zeta + 1 = 0; choose exterior branch.
    vec2 disc = cmul(z, z) - vec2(4.0, 0.0);
    float dr = length(disc);
    float sy = disc.y >= 0.0 ? 1.0 : -1.0;
    vec2 sq = vec2(sqrt(max(0.5 * (dr + disc.x), 0.0)), sy * sqrt(max(0.5 * (dr - disc.x), 0.0)));
    vec2 zA = 0.5 * (z + sq), zB = 0.5 * (z - sq);
    vec2 zeta = dot(zA - z0, zA - z0) > dot(zB - z0, zB - z0) ? zA : zB;

    // Distance from the Joukowski cylinder & exact conformal Jacobian |dz/dzeta| = |1 - 1/zeta^2|.
    vec2 rel = zeta - z0;
    float rC = length(rel);
    float dCirc = rC - R;
    vec2 jac = vec2(1.0, 0.0) - cdiv(vec2(1.0, 0.0), cmul(zeta, zeta));
    float jLen = max(length(jac), 0.08);
    // Physical signed distance to the wing surface in screen-height units (< 0 inside wing).
    float dWing = dCirc * jLen * sc;
    float wing = smoothstep(u, -u, dWing);

    // Exact Kutta-condition potential flow in wind-aligned cylinder coordinates w.
    vec2 w = rot(-aoa) * rel;
    float w2 = max(dot(w, w), R * R * 0.5);
    float R2 = R * R;
    float bendK = clamp(kp[3], 0.0, 1.8);
    float circ = 2.0 * R * sin(aoa + beta) * bendK;
    // Exact stream function psi (psi == 0 everywhere on airfoil & trailing wake!) and potential phi.
    float psi = w.y * (1.0 - R2 / w2) + circ * log(max(rC / R, 0.5));
    float phi = w.x * (1.0 + R2 / w2) - circ * atan(w.y, w.x);

    // Exact analytical flow velocity magnitude V = |grad_z psi| for Bernoulli suction & AA width.
    float w4 = w2 * w2;
    vec2 dPsiW = vec2(2.0 * R2 * w.x * w.y / w4 + circ * w.x / w2,
                      1.0 - R2 * (w.x * w.x - w.y * w.y) / w4 + circ * w.y / w2);
    float speed = clamp(length(dPsiW) / max(jLen, 0.12), 0.0, 2.4);

    // Narrow viscous wake anchored on the exact trailing-edge streamline (psi == 0).
    vec2 tePos = wingC + rot(-aoa) * vec2(2.0 * sc, 0.0);
    float dxWake = q.x - tePos.x;
    float wakeY = psi * sc;
    float wakeHalf = 0.022 + 0.088 * max(dxWake, 0.0);
    float wakeEnv = smoothstep(-0.005, 0.11, dxWake) * exp(-pow2(wakeY / wakeHalf));
    float wakeGrow = smoothstep(0.0, 0.24, dxWake) * exp(-max(dxWake, 0.0) * 0.55);
    // Subtle multi-harmonic vortex-street tremor strictly along the narrow viscous shear wake.
    float wakeOsc = 0.65 * sin(dxWake * 10.5 - T * 0.46) + 0.35 * sin(dxWake * 17.5 - T * 0.74 + 1.3);
    float wakeRip = wakeEnv * wakeGrow * 0.019 * kp[4] * wakeOsc;
    float psiDisp = psi + wakeRip / sc;

    // Silky wind-tunnel smoke-rake filaments: breathable spacing, tighter over upper suction camber.
    float linesN = (1.55 + kp[0] * 4.15) * (sc / 0.15);
    float sv = psiDisp * linesN;
    float gradPx = max(speed * linesN * (u / sc), 0.006);
    float distF = abs(fract(sv - 0.5) - 0.5);
    // Crisp laminar smoke upstream; gently softened and diffused inside the viscous trailing wake.
    float coreW = 0.017 + 0.048 * wakeEnv + 0.85 * gradPx;
    float coreLine = 1.0 - smoothstep(0.32 * gradPx, coreW, distF);
    float softHalo = exp(-pow2(distF / (0.11 + 0.14 * wakeEnv))) * (0.20 + 0.12 * wakeEnv);
    // Physically advected Lagrangian smoke wisps along phi (stretch & accelerate over the wing).
    float lineId = floor(sv);
    float wisp1 = vn(vec2(phi * 0.44 - T * 0.22 + lineId * 2.13, lineId * 3.71));
    float wisp2 = vn(vec2(phi * 1.05 - T * 0.42 - lineId * 1.47, lineId * 1.93));
    float wisp = 0.64 + 0.28 * wisp1 + 0.12 * wisp2;
    // Slight fade right at the stagnation nose where the dividing filament splits cleanly.
    float stagFade = smoothstep(0.04, 0.24, speed);
    // Quiet wind-tunnel chamber vertical framing: calmer at top/bottom walls, richer near the wing.
    float rakeEnv = 0.36 + 0.64 * smoothstep(0.54, 0.12, abs(q.y));
    float nearWing = exp(-abs(psiDisp) * 0.48);
    // Subtle emphasis on the dividing stagnation & Kutta trailing-edge streamline (psi == 0).
    float isDiv = exp(-pow2(psiDisp * 12.0)) * 0.22;
    // Delicate diffused vapor haze along the viscous shear layer directly behind the trailing edge.
    float wakeHaze = wakeEnv * wakeGrow * (0.55 + 0.45 * vn(vec2(dxWake * 6.0 - T * 0.34, wakeY * 22.0))) * 0.15 * kp[4];
    float smoke = ((coreLine * (0.68 + 0.22 * nearWing + isDiv) + softHalo * (0.75 + 0.35 * nearWing)) * wisp * (0.35 + 0.65 * stagFade) * rakeEnv + wakeHaze) * (1.0 - wing);

    // True Bernoulli low-pressure suction zone glow (kp[5]) wherever flow accelerates past free stream.
    float suction = smoothstep(1.04, 1.58, speed) * exp(-max(dWing, 0.0) * 4.6) * kp[5] * (1.0 - wing);
    // Quiet pressure-cushion highlight right at the nose stagnation split.
    float stagDot = exp(-pow2(speed / 0.20)) * exp(-max(dWing, 0.0) * 26.0) * (1.0 - wing) * 0.18 * kp[5];

    // Calm dark wind-tunnel test section background (stays pure white on light pages).
    float bgG = 0.020 + 0.012 * smoothstep(0.60, 0.0, length(q - wingC));
    float sg = bgG + 0.32 * suction + 0.50 * smoke + stagDot;
    float sa = 0.36 * smoke + 0.88 * suction + 0.45 * stagDot;
    float sc2 = 0.78 * suction + 0.40 * wakeEnv * smoke;
    float sh = (0.19 * coreLine * wisp * (0.35 + 0.65 * smoothstep(0.95, 1.52, speed)) * rakeEnv + 0.18 * suction * suction) * (1.0 - wing) * (0.45 + 0.55 * kp[5]);
    float sk = 0.24 * (1.0 - min(1.0, smoke * 1.45 + suction * 1.6));

    // Soft solid machined airfoil model: analytical upper-camber lighting, gentle beveled crown,
    // satin dark-graphite belly shadow, fine spanwise brushed grain — NO neon outline!
    if (wing > 0.001) {
        // Exact smooth outward surface normal via conformal map rotation of cylinder normal.
        vec2 nSurf = normalize(rot(-aoa) * cmul(jac, rel) + vec2(1e-5, 0.0));
        float litUp = clamp(dot(nSurf, normalize(vec2(-0.32, 0.95))), 0.0, 1.0);
        // Smooth vertical camber gradient inside the solid wing cross-section.
        float camberMid = 0.145 * (1.0 - clamp(z.x * z.x / 4.0, 0.0, 1.0));
        float skinY = (z.y - camberMid) / max(0.32 * (1.0 - 0.18 * (z.x + 1.0)), 0.075);
        float upper = smoothstep(-0.55, 0.72, skinY);
        float rimBand = exp(-max(-dWing, 0.0) * 52.0);
        // Overhead wind-tunnel lamp grazing ONLY the top curved nose and upper camber shoulder.
        float topSheen = pow(litUp, 2.0) * rimBand * smoothstep(1.95, -0.8, z.x);
        // Subtle matte bounce light along the lower belly so the solid underside separates from darkness.
        float bellyRim = smoothstep(-0.1, -0.85, nSurf.y) * exp(-max(-dWing, 0.0) * 38.0) * 0.065;
        float brushed = 0.94 + 0.12 * vn(vec2(z.x * 7.5, z.y * 52.0));
        float wingG = (0.072 + 0.175 * upper + 0.185 * topSheen + bellyRim) * brushed;
        float wingInk = clamp(0.78 - 0.40 * upper - 0.34 * topSheen, 0.16, 0.84);
        float wingA = 0.22 + 0.28 * topSheen;
        sg = mix(sg, wingG, wing);
        sa = mix(sa, wingA, wing);
        sk = mix(sk, wingInk, wing);
        sh = mix(sh, 0.18 * topSheen, wing);
        sc2 *= 1.0 - wing;
    }

    g = clamp(sg, 0.0, 0.95);
    a = clamp(sa * mix(1.35, 0.6, peak), 0.0, 1.0);
    c2 = clamp(sc2, 0.0, 0.90);
    hot = clamp(sh, 0.0, 0.65);
    ink = clamp(sk, 0.0, 0.90);
    wh = 0.84;
}`,
};
