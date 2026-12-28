/* Warm places at night. */


/* Candlelight: a sculpted beeswax pillar with a recessed molten wax cup,
 * curved glowing wick, luminous teardrop flame and seamless warm ambient glow. */
export const CANDLE_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float sc = max(kp[2], 0.08);
    vec2 q = obj(rp, kp[0], kp[1], 0.0) / sc;
    float u = 1.0 / (sc * unit());
    float lightPage = step(0.5, dot(base, vec3(0.3333)));
    float T = t;

    // Slow, calm draft sway & gentle flame breathing (steady like a quiet room).
    float sway = kp[5] * 0.044 * (sin(T * 0.74) + 0.36 * sin(T * 1.52 + 1.3));
    float breath = 1.0 + 0.026 * sin(T * 0.85) + 0.014 * sin(T * 1.92 + 0.8);
    float fh = max(kp[3], 0.12) * 0.48 * breath;

    // Seamless warm candlelight halo filling the dark room (zero bounding-box cuts!).
    vec2 fc = vec2(sway * 0.50, 0.08 + 0.38 * fh);
    float rd = length(q - fc);
    float glowK = kp[4];
    float nearHalo = exp(-rd * 2.85) * 0.58 + exp(-rd * 7.2) * 0.36;
    float roomGlow = exp(-rd * 1.18) * 0.34 + exp(-rd * 0.48) * 0.08;
    // Soft seamless flame radiance evaluated everywhere (no fy-clipped edges or apex whiskers!).
    vec2 dfRad = vec2((q.x - sway * 0.42) * 2.2, (q.y - (0.056 + 0.42 * fh)) * 1.45 / max(fh, 0.15));
    float flameBloom = exp(-length(dfRad) * 2.55) * 0.34 * glowK;
    float halo = glowK * (nearHalo + roomGlow * (1.0 - 0.76 * lightPage));
    // Soft warm light falloff in dark mode; pure crisp white page with intimate golden bloom in light mode.
    float sg = mix(0.018 + halo * 0.76 + flameBloom * 0.42, 0.006 + glowK * nearHalo * 0.035, lightPage);
    float sa = mix(clamp(0.42 * halo, 0.0, 0.80), 0.04 * nearHalo, lightPage);
    float slamp = clamp(glowK * (nearHalo * mix(0.84, 0.52, lightPage) + pow(roomGlow, 1.38) * mix(0.54, 0.05, lightPage)) + flameBloom * mix(0.62, 0.34, lightPage), 0.0, 0.96);
    float sh = (1.0 - lightPage) * clamp((0.22 * exp(-rd * 4.6) + 0.20 * flameBloom) * glowK, 0.0, 0.46);
    float sk = (1.0 - lightPage) * clamp(0.46 * (1.0 - clamp(halo * 1.55, 0.0, 1.0)), 0.0, 0.56);

    // Sculpted 3D beeswax pillar (y <= rim) with slightly softened top shoulders & organic melted lip.
    float cw = 0.215;
    float nxRaw = q.x / cw;
    float nx = clamp(nxRaw, -1.0, 1.0);
    // Natural slightly asymmetrical hand-burned rim profile (low melted dip on left-center, fuller rim sides).
    float rimDip = -0.024 + 0.022 * pow(abs(nx), 1.7) + 0.009 * sin(nx * 3.8 + 0.7) * (1.0 - 0.5 * nx * nx);
    // Soft rounded chamfer on top outer candle corners so edges look like soft wax, never cut sheet metal.
    float cornerDrop = 0.018 * pow(max(abs(nx) - 0.72, 0.0) / 0.28, 2.2);
    float frontRimY = rimDip - cornerDrop;
    // Recessed back wall of the 3D elliptical melted wax cup visible just behind the wick.
    float cupCy = -0.012;
    float cupRy = 0.044;
    float backRimY = cupCy + cupRy * sqrt(max(1.0 - nx * nx * 0.96, 0.0)) * (0.94 + 0.06 * sin(nx * 5.0));

    float sideMask = smoothstep(cw + 1.3 * u, cw - 1.3 * u, abs(q.x));
    float inBody = sideMask * smoothstep(frontRimY + 1.3 * u, frontRimY - 1.3 * u, q.y);
    float inCup = smoothstep(cw * 0.98 + 1.2 * u, cw * 0.94 - 1.2 * u, abs(q.x))
                * smoothstep(backRimY + 1.3 * u, backRimY - 1.3 * u, q.y)
                * smoothstep(frontRimY - 1.5 * u, frontRimY + 1.5 * u, q.y);

    // Subtle frozen wax rivulets rolling softly down the outer beeswax cylinder.
    float dBelow = max(frontRimY - q.y, 0.0);
    float cyl = sqrt(max(1.0 - nx * nx, 0.0));
    float subK = kp[6];

    if (inCup > 0.001) {
        // Interior glowing molten wax well cradling the wick: incandescent golden center, raised pale back rim.
        float wellDist = length(vec2(q.x * 1.15, (q.y - (cupCy + 0.004)) * 3.4));
        float poolGlow = exp(-wellDist * 4.5) * (0.62 + 0.38 * subK);
        float backLip = smoothstep(0.016, 0.0, abs(q.y - backRimY)) * (0.55 + 0.45 * cyl);
        float cupDarkG = 0.14 + 0.44 * poolGlow + 0.22 * backLip * (0.4 + 0.6 * subK);
        float cupLightG = 0.18 + 0.12 * (1.0 - cyl) - 0.10 * poolGlow;
        sg = mix(sg, mix(cupDarkG, max(cupLightG, 0.06), lightPage), inCup);
        sa = mix(sa, mix(0.28, 0.12, lightPage), inCup);
        slamp = mix(slamp, clamp(0.45 + 0.52 * poolGlow + 0.18 * backLip, 0.0, 0.96) * (0.55 + 0.45 * glowK), inCup);
        sh = mix(sh, (1.0 - lightPage) * (0.34 * poolGlow + 0.14 * backLip), inCup);
        sk = mix(sk, mix(0.28 * (1.0 - poolGlow), 0.16, lightPage), inCup);
    }

    if (inBody > 0.001) {
        // Real cylindrical beeswax subsurface scattering: warm glowing translucent honey-amber crown
        // diffusing softly down the body into quiet matte shadowed wax below.
        float subDeep = exp(-dBelow * 2.55) * subK;
        float subRim = exp(-dBelow * 11.5) * (0.55 + 0.45 * subK);
        // Subtle vertical organic wax drip bead on the right-front shoulder.
        float dripX1 = abs(nx - 0.42);
        float dripLen1 = 0.24;
        float drip1 = smoothstep(0.11, 0.02, dripX1) * smoothstep(dripLen1 + 0.02, dripLen1 - 0.04, dBelow)
                    * (0.6 + 0.4 * exp(-pow2((dBelow - dripLen1 + 0.03) / 0.035)));
        float dripX2 = abs(nx + 0.58);
        float drip2 = smoothstep(0.085, 0.015, dripX2) * smoothstep(0.14, 0.09, dBelow);
        float drip = clamp(drip1 * 0.85 + drip2 * 0.65, 0.0, 1.0);
        // Rim thickness highlight right along the curved translucent front edge of the wax lip.
        float frontLip = smoothstep(0.018, 0.0, dBelow) * (0.45 + 0.55 * cyl);
        float waxGrain = 0.96 + 0.08 * vn(vec2(q.x * 28.0, q.y * 14.0));

        // Dark mode: lush warm translucent beeswax glowing amber-ivory near top, receding smoothly into shadow.
        float darkWaxG = (0.045 + 0.135 * pow(cyl, 0.85) + subDeep * (0.36 + 0.44 * cyl) + 0.14 * subRim * cyl + 0.10 * drip * subDeep + 0.14 * frontLip) * waxGrain;
        // Light mode: crisp sculpted ivory-parchment candle column with subtle clean side shading (zero mud!).
        float lightWaxG = (0.14 + 0.22 * (1.0 - pow(cyl, 0.75)) + 0.05 * drip + 0.06 * smoothstep(0.10, 0.75, dBelow)) * waxGrain;

        sg = mix(sg, mix(clamp(darkWaxG, 0.0, 0.92), clamp(lightWaxG, 0.05, 0.48), lightPage), inBody);
        sa = mix(sa, mix(0.24 * (0.4 + 0.6 * subDeep), 0.10, lightPage), inBody);
        slamp = mix(slamp, clamp((subDeep * (0.58 + 0.34 * cyl) + 0.22 * frontLip) * mix(1.0, 0.52, lightPage), 0.0, 0.92), inBody);
        sh = mix(sh, (1.0 - lightPage) * (0.26 * subRim * cyl + 0.14 * frontLip * subK), inBody);
        sk = mix(sk, mix(clamp(0.72 * (1.0 - 0.85 * subDeep) * (1.0 - 0.55 * cyl), 0.0, 0.80),
                         clamp(0.22 * (1.0 - cyl) + 0.08 * smoothstep(0.15, 0.8, dBelow), 0.0, 0.30), lightPage), inBody);
    }

    // Gently curved braided charred cotton wick with glowing ember tip (smooth anti-aliased ends!).
    float wY = clamp((q.y - (cupCy - 0.010)) / 0.105, 0.0, 1.0);
    float wickCurve = 0.011 * wY * wY + 0.09 * sway * wY;
    float wickD = abs(q.x - wickCurve);
    float wickR = mix(0.0085, 0.0062, wY);
    float wick = smoothstep(wickR + 1.2 * u, wickR - 0.8 * u, wickD)
               * smoothstep(cupCy - 0.012 - u, cupCy - 0.004 + u, q.y)
               * smoothstep(0.098 + u, 0.088 - u, q.y);
    if (wick > 0.001) {
        float tipCoal = smoothstep(0.68, 0.98, wY);
        // Dark mode: deep charred matte black cotton with warm ember tip.
        // Light mode: crisp dark burnt-charcoal wick (via g + a + hot = tone * 0.35!) with ember tip.
        sg = mix(sg, mix(0.04 + 0.38 * tipCoal, 0.92 - 0.45 * tipCoal, lightPage), wick);
        sa = mix(sa, lightPage * 0.65 * (1.0 - tipCoal), wick);
        slamp = mix(slamp, 0.94 * tipCoal, wick);
        sh = mix(sh, mix(0.28 * tipCoal, 0.82 * (1.0 - tipCoal), lightPage), wick);
        sk = mix(sk, mix(0.90, 0.65, lightPage) * (1.0 - tipCoal), wick);
    }

    // Luminous teardrop candle flame: plump rounded cradle below, clean smooth convex taper to apex.
    float fy = (q.y - 0.056) / fh;
    if (fy > -0.06 && fy < 1.06) {
        float fClamp = clamp(fy, 0.0, 1.0);
        // Natural fluid bend swaying softly near the upper half while anchored cleanly at the wick.
        float bend = sway * pow(fClamp, 1.65) + 0.010 * (1.0 - fClamp);
        float fx = q.x - bend;
        // True smooth flame teardrop profile: round parabolic cradle below, clean sleek convex apex (zero whisker!).
        float fWidth = 0.136 * pow(max(sin(fClamp * 3.14159265), 0.0), 0.58) * pow(max(1.0 - fClamp * 0.72, 0.0), 0.62);
        float dNorm = abs(fx) / max(fWidth, 0.0022);

        // Soft luminous outer flame body + radiant incandescent yellow-white upper core.
        float edgeSoft = 2.6 * u / max(fWidth, 0.018);
        float flBody = smoothstep(1.02 + edgeSoft, 0.60 - edgeSoft * 0.35, dNorm)
                     * smoothstep(0.0, 0.055, fy) * smoothstep(1.0, 0.86, fy);
        // Bright incandescent mantle peaking smoothly across the upper 2/3 of the teardrop.
        float incand = smoothstep(0.76, 0.08, dNorm) * smoothstep(0.16, 0.46, fy) * smoothstep(0.94, 0.54, fy);
        // Subtle translucent vapor zone directly above the glowing wick tip (never a black dot!).
        float wickHollow = smoothstep(0.48, 0.08, dNorm) * smoothstep(0.02, 0.14, fy) * smoothstep(0.30, 0.14, fy);

        // Warm golden candlelight in BOTH dark and light modes (never turns into a muddy brown leaf on light!).
        float flDarkG = clamp(0.78 + 0.22 * incand - 0.24 * wickHollow, 0.0, 0.98);
        float flLightG = clamp(0.09 + 0.07 * (1.0 - incand), 0.04, 0.20);

        sg = mix(sg, mix(flDarkG, flLightG, lightPage), flBody);
        sa = mix(sa, mix(0.20, 0.05, lightPage), flBody);
        float flLamp = clamp(0.78 + 0.22 * incand - 0.26 * wickHollow, 0.36, 1.0);
        slamp = clamp(max(slamp, flLamp * flBody), 0.0, 1.0);
        sh = mix(sh, (1.0 - lightPage) * clamp((0.48 + 0.50 * incand) * (1.0 - 0.62 * wickHollow), 0.0, 0.96), flBody);
        sk *= 1.0 - flBody;
    }

    g = clamp(sg, 0.0, 0.98);
    a = clamp(sa * mix(1.35, 0.6, peak), 0.0, 1.0);
    hot = clamp(sh, 0.0, 0.94);
    ink = clamp(sk, 0.0, 0.88);
    lamp = clamp(slamp, 0.0, 1.0);
    wh = 0.90;
}
`;

/* Cathedral light: Gothic rose window tracery casting slanted dusty sunbeams. */
export const CATHEDRAL_FIELD = `
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    vec2 q = obj(rp, kp[0], kp[1], 0.0);
    float R = max(kp[2], 0.08), u = 1.0 / unit(), T = t;
    float ang = radians(kp[6]);
    vec2 dir = vec2(sin(ang), -cos(ang)), perp = vec2(cos(ang), sin(ang));

    // Volumetric sunbeams streaming from the rose window along dir.
    float al = dot(q, dir), ac = dot(q, perp);
    float spread = R * (0.95 + 0.55 * max(al, 0.0));
    float inCone = smoothstep(-0.15 * R, 0.25 * R, al) * exp(-pow2(ac / max(spread, 0.05)) * 1.6);
    float rayTex = 0.45 + 0.55 * pow2(0.5 + 0.5 * sin(ac / max(spread, 0.05) * 14.0 + 1.8 * fbv(vec2(ac * 3.5, al * 0.8 + 0.10 * T))));
    float rays = kp[4] * inCone * rayTex * exp(-max(al, 0.0) * 0.95) * (0.75 + 0.35 * fbv(q * 2.2 - dir * 0.12 * T));
    g = 0.02 + 0.58 * rays;
    a = clamp(0.88 * rays, 0.0, 1.0);
    hot = 0.28 * rays * rays;
    ink = 0.62 * (1.0 - clamp(rays * 1.6, 0.0, 1.0));

    // Rose window tracery geometry.
    vec2 w = q / R;
    float r = length(w), th = atan(w.y, w.x), uw = u / R;
    float N = floor(kp[3] + 0.5);
    if (r < 1.12) {
        float inWin = smoothstep(1.0 + uw, 1.0 - uw, r);
        float sec = abs(mod(th + 3.14159 / N, 6.28318 / N) - 3.14159 / N);
        float spoke = smoothstep(0.024 + uw, 0.012, r * sin(sec));
        float ring1 = smoothstep(0.032 + uw, 0.018, abs(r - 0.98));
        float ring2 = smoothstep(0.025 + uw, 0.012, abs(r - 0.62));
        float ring3 = smoothstep(0.024 + uw, 0.012, abs(r - 0.26));
        // Pointed trefoil / petal arches in outer ring.
        vec2 pc = vec2(r * cos(sec) - 0.78, r * sin(sec));
        float tref = smoothstep(0.022 + uw, 0.010, abs(length(pc) - 0.17));
        vec2 ic = vec2(r * cos(sec) - 0.44, r * sin(sec));
        float innerArch = smoothstep(0.020 + uw, 0.010, abs(length(ic) - 0.14));
        float stone = max(max(ring1, max(ring2, ring3)), max(spoke * step(0.16, r), max(tref, innerArch)));
        float glass = inWin * (1.0 - stone);
        float paneCol = 0.35 + 0.65 * h3(vec2(floor((th + 3.14159) / (6.28318 / N)), floor(r * 3.0)));
        float glow = (0.55 + 0.45 * (1.0 - r * 0.5)) * (0.85 + 0.15 * sin(0.2 * T + r * 4.0));
        g = mix(g, glow * (0.45 + 0.55 * paneCol), glass);
        a = mix(a, clamp(0.55 + 0.5 * paneCol, 0.0, 1.0), glass);
        hot = mix(hot, 0.52 * (1.0 - r * 0.6) * paneCol, glass);
        ink = mix(ink, 0.85, stone * inWin);
        g = mix(g, 0.06, stone * inWin);
        a *= 1.0 - 0.85 * stone * inWin;
        hot *= 1.0 - stone * inWin;
    }

    // Floating dust motes illuminated inside the sunbeams.
    if (kp[5] > 0.01) {
        vec2 ms = q * 6.5 + vec2(0.02 * T, -0.045 * T), mc = floor(ms), mf = fract(ms);
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
            vec2 k = vec2(float(i), float(j)), id = mod(mc + k, 251.0);
            float h = h3(id + 3.7);
            if (h > kp[5] * 0.42) continue;
            vec2 o = 0.2 + 0.6 * vec2(h3(id + 1.1), h3(id + 8.3)) + 0.08 * vec2(sin(T * 0.5 + 20.0 * h), cos(T * 0.4 + 15.0 * h));
            float d = length(mf - k - o);
            float mote = exp(-d * d * 180.0) * (0.35 + 1.4 * inCone) * (0.6 + 0.4 * sin(T * 1.8 + 40.0 * h));
            g += 0.85 * mote; a = max(a, mote); hot = max(hot, 0.7 * mote);
        }
    }
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

