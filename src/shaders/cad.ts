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

    /* Airfoil tunnel: precision NACA wing section in a laminar wind tunnel with
     * smooth potential-flow smoke ribbons, stagnation contour & pressure glow. */
    turbineflow: `
void field(vec2 rp, vec2 p, float px, out float g, out float a) {
    float u = 1.0 / unit(), w = lw();
    vec2 uv = rp / max(ref, vec2(1.0));
    vec2 q = vec2((uv.x - 0.5) * ref.x / max(ref.y, 1.0), 0.5 - uv.y);
    float tm = t * kp[2] * 0.7;
    float aoa = radians(kp[1]) + 0.05 * sin(tm * 0.25);
    vec2 aq = rot(-aoa) * (q + vec2(0.06, 0.0));
    // Classic NACA 0016 symmetrical/cambered airfoil profile (x in -0.28..0.34)
    float xt = clamp((aq.x + 0.28) / 0.62, 0.0, 1.0);
    float camber = 0.025 * sin(xt * 3.14159);
    float halfT = 0.16 * (0.2969 * sqrt(max(xt, 1e-4)) - 0.1260 * xt - 0.3516 * xt * xt + 0.2843 * xt * xt * xt - 0.1015 * xt * xt * xt * xt) * 2.2;
    float inX = step(-0.28, aq.x) * step(aq.x, 0.34);
    float dyWing = abs(aq.y - camber) - halfT;
    float wing = inX * (1.0 - smoothstep(-0.004, 0.004, dyWing));
    float wingRim = inX * ln(dyWing / u, w * 1.45);

    // Potential-flow stream function deflecting cleanly up and over the lifting airfoil
    vec2 cq = q + vec2(0.04, 0.0);
    float r2 = max(dot(cq * vec2(0.75, 1.35), cq * vec2(0.75, 1.35)), 0.032);
    float circ = sin(aoa) * 0.14 * kp[3];
    float psi = q.y * (1.0 - 0.014 / r2) + circ * log(r2 + 0.08) * 0.24;
    // Gentle downstream Karman wake ripple behind trailing edge
    float wake = smoothstep(0.28, 0.52, q.x) * exp(-pow2((q.y + 0.04 * sin(aoa)) * 6.5));
    psi += wake * 0.024 * sin(q.x * 22.0 - tm * 3.2) * kp[4];

    // Crisp luminous wind-tunnel smoke streamlines
    float linesN = 6.0 + kp[0] * 14.0;
    float sv = psi * linesN;
    float dLine = abs(fract(sv - 0.5) - 0.5) / (linesN * u * 1.1);
    float smoke = (1.0 - smoothstep(0.4, 1.6, dLine)) * (1.0 - wing);
    float pulse = 0.68 + 0.32 * sin(q.x * 12.0 - tm * 2.4 + floor(sv) * 1.3);
    // Low-pressure suction glow above the upper airfoil camber
    float suction = exp(-length((aq - vec2(-0.04, 0.11)) * vec2(2.6, 5.5)) * 1.8) * (0.4 + 0.6 * abs(sin(aoa) * 3.0)) * kp[5] * (1.0 - wing);

    g = clamp(0.04 + suction * 0.58 + smoke * 0.78 * pulse + wingRim * 0.92, 0.0, 1.0);
    g = mix(g, 0.05 + wingRim * 0.85, wing * 0.9);
    a = clamp(suction * 1.0 + smoke * 0.92 + wingRim * 0.95, 0.0, 1.0);
    c2 = clamp(suction * 0.95 + wake * smoke * 0.85, 0.0, 1.0);
    hot = clamp((smoke * pulse * 0.52 + wingRim * 0.75 + suction * 0.35) * kp[5], 0.0, 1.0);
    ink = clamp(wing * (1.0 - wingRim) * 0.92, 0.0, 0.94);
    wh = 0.84;
}`,
};
