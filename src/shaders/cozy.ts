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

/* Cathedral light (Plan B): Gothic rose window cropped at the upper-right, casting
 * silky sunbeams, dust motes, and jewel-toned stained-glass light wrapping across
 * a sculpted limestone ashlar wall and fluted Gothic arcade columns. */
export const CATHEDRAL_FIELD = `
// Authentic Gothic rose window tracery (medallions centered cleanly BETWEEN radial spokes, zero bisected circles!).
// Returns vec4(inGlass, inStoneTracery, glassLuminance, colorMix [0=cool/violet..1=warm/gold]).
vec4 cathedralRose(vec2 w, float N, float uw, float softBlur) {
    float r = length(w);
    if (r > 1.14) return vec4(0.0);
    float th = atan(w.y, w.x);
    float blur = max(uw, softBlur);
    float inWin = smoothstep(1.00 + blur, 1.00 - blur, r);
    float outerFrame = smoothstep(1.11 + blur, 1.07 - blur, r) * smoothstep(0.95 - blur, 0.99 + blur, r);

    float stepA = 6.2831853 / N;
    // Petal centers sit at angle (k + 0.5)*stepA; radial colonnette spokes sit at angle k*stepA!
    float petIdx = floor((th + 3.14159265) / stepA);
    float spokeAng = abs(mod(th + 0.5 * stepA, stepA) - 0.5 * stepA); // 0 right along spokes
    float midAng   = abs(mod(th, stepA) - 0.5 * stepA);               // 0 right along center of each petal bay!

    // Concentric carved limestone tracery rings.
    float ringOuter = smoothstep(0.036 + blur, 0.015, abs(r - 0.985));
    float ringMid   = smoothstep(0.024 + blur, 0.010, abs(r - 0.625));
    float ringInner = smoothstep(0.022 + blur, 0.009, abs(r - 0.255));
    // Radial colonnettes stop cleanly at ringInner (oculus stays open jewel!) and sit BETWEEN medallions!
    float spoke = smoothstep(0.019 + blur, 0.008, r * sin(spokeAng)) * smoothstep(0.23, 0.26, r);
    // Outer rosette medallions centered cleanly in each petal bay (along midAng = 0, NEVER split by a spoke!).
    float bayHalf = 3.14159265 / N;
    float medR = clamp(0.74 * bayHalf * 0.80, 0.075, 0.145);
    vec2 pc = vec2(r * cos(midAng) - 0.805, r * sin(midAng));
    float medD = length(pc);
    float medRing = smoothstep(0.018 + blur, 0.008, abs(medD - medR)) * smoothstep(0.58, 0.64, r);
    // Inner Gothic trefoil lancet arches centered cleanly inside each bay between ringInner and ringMid!
    float archR = clamp(0.68 * bayHalf * 0.45, 0.055, 0.115);
    vec2 ic = vec2(r * cos(midAng) - 0.445, r * sin(midAng));
    float inD = length(ic);
    float inArch = smoothstep(0.016 + blur, 0.007, abs(inD - archR)) * smoothstep(0.24, 0.29, r) * smoothstep(0.66, 0.60, r);
    // Delicate inner central rosette quatrefoil tracery (smooth open jewel core, no stark black hole!).
    float corePet = smoothstep(0.014 + blur, 0.006, abs(r - (0.14 + 0.035 * cos(th * 6.0))));

    float tracery = max(max(max(ringOuter, ringMid), max(ringInner, corePet)), max(spoke, max(medRing, inArch)));
    float stone = clamp(max(tracery * inWin, outerFrame), 0.0, 1.0);
    float glass = clamp(inWin * (1.0 - tracery), 0.0, 1.0);

    // Smooth optical color field per bay & concentric zone (no hard discontinuity jumps when projected softly!).
    float altBay = 0.5 + 0.5 * cos(petIdx * 3.14159265); // alternates cleanly 0 / 1 around the rose!
    float triBay = 0.5 + 0.5 * cos(petIdx * 2.0943951);  // 3-fold Cathedral harmony
    float inCore = smoothstep(0.29 + softBlur, 0.21 - softBlur, r);
    float inMed  = smoothstep(medR + softBlur, medR - 0.02 - softBlur, medD) * smoothstep(0.58, 0.66, r);
    float inArchBay = smoothstep(archR + softBlur, archR - 0.02 - softBlur, inD) * smoothstep(0.24, 0.30, r);

    // Warm golden-amber center + alternating ruby-amber & sapphire/amethyst outer medallions & lancets!
    float colMix = mix(0.22 + 0.46 * triBay, 0.88 * altBay + 0.14 * (1.0 - altBay), inMed);
    colMix = mix(colMix, 0.78 * (1.0 - altBay) + 0.20 * altBay, inArchBay * 0.75);
    colMix = mix(colMix, 0.94, inCore);

    // Subtle hand-blown cathedral antique glass mottling (seed-glass texture inside each pane!).
    float glassTex = 0.76 + 0.24 * vn(w * 26.0 + vec2(petIdx * 1.7, 3.1));
    float gLum = (0.56 + 0.44 * (1.0 - r * 0.42)) * glassTex * (0.72 + 0.28 * h3(vec2(mod(petIdx, N), floor(r * 3.0) + 1.4)));
    return vec4(glass, stone, clamp(gLum, 0.22, 1.0), clamp(colMix, 0.0, 1.0));
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / max(ref.y, 1.0), wd = ref.x / max(ref.y, 1.0);
    vec2 q = rp / max(ref.y, 1.0);
    float lightPage = step(0.5, dot(base, vec3(0.3333)));
    float T = t;

    // Monumental Gothic rose window poised at the UPPER-RIGHT edge, partly outside the page!
    // Adapts smoothly on portrait phones so the window arc & diagonal stained-glass projection stay well-framed.
    float narrow = smoothstep(0.55, 1.15, wd);
    float R = clamp(kp[2], 0.08, 0.60) * mix(1.38, 1.62, narrow);
    vec2 winCtr = vec2((kp[0] + mix(0.30, 0.42, narrow)) * wd, kp[1] - 0.06);
    float N = clamp(floor(kp[3] + 0.5), 6.0, 20.0);
    float rayK = clamp(kp[4], 0.0, 1.50);
    float dustK = clamp(kp[5], 0.0, 1.50);
    // Subtle steady atmospheric shimmer in the dust-filled sunbeams (calm continuous motion, no turnaround stops).
    float sunBreath = 0.94 + 0.06 * sin(0.24 * T + 0.7);
    // Rays pour diagonally down-left from the upper-right rose window across the nave wall & columns!
    float ang = radians(kp[6]);
    vec2 rDir = normalize(vec2(-sin(ang) - 0.28, cos(ang)));
    vec2 rPerp = vec2(rDir.y, -rDir.x);

    // --- 1) COURSED LIMESTONE ASHLAR NAVE WALL ---
    float rowW = q.y * 12.5;
    float rId = floor(rowW), rFr = fract(rowW);
    float colW = q.x * 5.2 + 0.48 * mod(rId, 2.0) + 0.12 * h3(vec2(rId, 2.1));
    float cId = floor(colW), cFr = fract(colW);
    float stoneTone = h3(vec2(cId, rId + 4.3));
    float mortarW = max(smoothstep(0.036, 0.0, min(rFr, 1.0 - rFr)), smoothstep(0.024, 0.0, min(cFr, 1.0 - cFr))) * 0.54;
    float stoneGrain = 0.58 * fbv(q * 22.0 + stoneTone * 6.0) + 0.42 * vn(q * 64.0);
    // Subtle carved stone cornice string-course running gracefully across the lower nave gallery.
    float dado = exp(-abs(q.y - 0.875) / 0.007) * 0.34;
    float wallTex = (0.045 + 0.025 * stoneTone + 0.018 * (stoneGrain - 0.45) + 0.032 * dado) * (1.0 - 0.56 * mortarW);

    // --- 2) STATELY FULL-HEIGHT GOTHIC CLUSTERED STONE COLUMNS & POINTED ARCADE ARCH ---
    // Full-height fluted piers grounded past the bottom edge (no hovering cut-off stumps in dark, light, or phone!).
    float colMask = 0.0, colCylX = 0.0, colFlute = 0.0, colLit = 0.0, colDepth = 0.0, colCastShad = 0.0;
    for (int i = 0; i < 2; i++) {
        float pcx = i == 0 ? wd * mix(0.20, 0.43, narrow) : wd * mix(-0.04, 0.13, narrow);
        float pw = i == 0 ? 0.062 : 0.048;
        float dK = i == 0 ? 1.0 : 0.72;
        float dx = (q.x - pcx) / pw;
        float inShaft = smoothstep(1.0 + u / pw, 1.0 - u / pw, abs(dx));
        // Subtle sculpted capital astragal ring neatly hugging the upper shaft (no floating stubs).
        float capBand = smoothstep(0.014, 0.0, abs(q.y - 0.19)) * smoothstep(1.08 + u / pw, 1.02 - u / pw, abs(dx));
        float pm = max(inShaft, capBand);
        // Clustered 5-rib Gothic stone pier fluting catching light from the upper-right rose window!
        float fl = 0.5 + 0.5 * cos(dx * 15.7079);
        float cNormX = clamp(dx * 0.85 + 0.24 * sin(dx * 15.7079), -1.0, 1.0); // +1 faces right toward the window!
        float lit = smoothstep(-0.38, 0.92, cNormX);
        if (pm > colMask) {
            colMask = pm;
            colCylX = clamp(dx, -1.0, 1.0);
            colFlute = fl;
            colLit = lit;
            colDepth = dK;
        }
        // Soft architectural shadow cast leftward onto the ashlar wall behind each pier.
        colCastShad = max(colCastShad, smoothstep(-1.0, -1.35, dx) * exp(-max(-1.0 - dx, 0.0) * 1.35) * 0.52 * dK);
    }
    // Delicate pointed Gothic arcade arch spring curving quietly between the two piers along the upper nave!
    float archCenter = wd * mix(0.08, 0.28, narrow);
    float archSpan = wd * mix(0.16, 0.15, narrow);
    float archR1 = length(vec2((q.x - (archCenter - archSpan * 0.55)), (q.y - 0.20) * 0.80));
    float archR2 = length(vec2((q.x - (archCenter + archSpan * 0.55)), (q.y - 0.20) * 0.80));
    float pointedD = abs(max(archR1, archR2) - archSpan * 1.48);
    float archMold = smoothstep(0.024, 0.007, pointedD) * smoothstep(0.22, 0.02, q.y) * (1.0 - colMask) * 0.65;

    // --- 3) SOFTLY PROJECTED STAINED-GLASS ROSETTE LIGHT WRAPPING ACROSS THE STONE WALL & COLUMN 0! ---
    float wallProjDist = mix(0.68, 0.96, narrow);
    vec2 projCtr = winCtr + rDir * wallProjDist;
    // Cylindrical 3D wrap: projected stained-glass rosette bends cleanly over Column 0's fluted stone shaft!
    float cylOffset = colMask * (0.052 * sqrt(max(1.0 - colCylX * colCylX, 0.0)) + 0.012 * colFlute);
    vec2 qProj = q - vec2(cylOffset, cylOffset * 0.32);
    vec2 dp = qProj - projCtr;
    float uP = dot(dp, rPerp) / max(R * 1.24, 0.12);
    float vP = dot(dp, rDir) / max(R * 1.54, 0.14);
    vec2 pw = vec2(uP, vP);
    float pr = length(pw);
    float inProj = smoothstep(1.20, 0.72, pr) * (1.0 - 0.72 * colCastShad);
    vec4 pGlass = vec4(0.0);
    if (inProj > 0.001) {
        pGlass = cathedralRose(pw * 0.96, N, 0.050, 0.052);
    }
    float surfCatch = mix((1.0 - 0.42 * mortarW) * (0.78 + 0.32 * stoneGrain),
                          (0.12 + 1.15 * colLit * (0.70 + 0.30 * colFlute)) * (0.82 + 0.24 * stoneGrain),
                          colMask);
    float projLight = inProj * pGlass.x * (0.45 + 0.55 * pGlass.z) * surfCatch * rayK * sunBreath;
    float projGlow = exp(-pr * pr * 1.30) * surfCatch * 0.30 * rayK * sunBreath * (1.0 - 0.65 * colCastShad);

    // --- 4) SILKY VOLUMETRIC SUNBEAMS STREAMING SMOOTHLY FROM THE UPPER-RIGHT ROSE WINDOW ---
    vec2 relW = q - winCtr;
    float al = dot(relW, rDir);
    float ac = dot(relW, rPerp);
    float spread = R * (0.98 + 0.36 * max(al, 0.0));
    float acN = ac / max(spread, 0.08);
    float inBeam = smoothstep(-0.10 * R, 0.24 * R, al) * exp(-acN * acN * 1.55);
    float shaftWave = 0.42 + 0.58 * pow2(0.5 + 0.5 * sin(acN * 10.5 + 0.85 * fbv(vec2(ac * 2.5 - 0.05 * T, al * 0.65 - 0.07 * T))));
    float beamWarm = 0.52 + 0.48 * cos(acN * 2.6) * exp(-acN * acN * 0.42);
    float airBeam = rayK * sunBreath * inBeam * shaftWave * exp(-max(al, 0.0) * 0.68) * (0.80 + 0.26 * fbv(q * 2.2 - rDir * 0.14 * T));

    // Base architectural limestone luminance: columns clearly catch soft nave ambient bounce from the right!
    float colBounce = exp(-abs(q.x - winCtr.x) * 0.65);
    float colBase = (0.048 + 0.145 * colLit * (0.64 + 0.36 * colFlute) * (0.55 + 0.45 * colBounce) + 0.018 * (stoneGrain - 0.45)) * colDepth;
    float archLum = wallTex * (1.0 - 0.65 * colCastShad) + 0.055 * archMold;
    archLum = mix(archLum, colBase, colMask);

    // Three-hue stained-glass light projection (lamp = amber/gold, a = amethyst/rose, c2 = sapphire/teal)!
    float warmP = smoothstep(0.36, 0.84, pGlass.w);
    float coolP = smoothstep(0.64, 0.16, pGlass.w);
    float midP  = 1.0 - abs(pGlass.w - 0.5) * 2.0;

    float warmCast = projLight * warmP * 0.96 + projGlow * 0.46 + airBeam * beamWarm * 0.54;
    float coolCast = projLight * coolP * 0.94 + projGlow * 0.34 + airBeam * (1.0 - beamWarm) * 0.56;
    float midCast  = projLight * midP * 0.88 + projGlow * 0.28 + airBeam * 0.62;

    float castTot = clamp(0.68 * projLight + 0.32 * projGlow + 0.42 * airBeam, 0.0, 0.94);
    float sgDark = clamp(archLum + castTot, 0.022, 0.96);
    float saDark = clamp(0.18 * archLum + 0.86 * midCast + 0.72 * coolCast + 0.72 * airBeam, 0.0, 0.96);
    float sc2Dark = clamp(0.90 * coolCast, 0.0, 0.90);
    float slampDark = clamp(0.94 * warmCast, 0.0, 0.96);
    float shDark = clamp(0.40 * projLight + 0.18 * airBeam * airBeam, 0.0, 0.70);
    float skDark = clamp(0.72 * (1.0 - clamp(castTot * 1.45, 0.0, 1.0)) + 0.16 * colCastShad + 0.12 * mortarW * (1.0 - castTot), 0.06, 0.86);

    // --- 5) MONUMENTAL CROPPED GOTHIC ROSE WINDOW (UPPER-RIGHT) ---
    vec2 w = (q - winCtr) / R;
    float rw = length(w);
    if (rw < 1.15) {
        vec4 rt = cathedralRose(w, N, u / R, 0.0);
        float innerBevel = smoothstep(0.06, 0.0, abs(rw - 1.01)) * 0.058;
        float stoneRim = 0.048 + innerBevel + 0.022 * stoneGrain;
        float winGlow = (0.68 + 0.32 * (1.0 - rw * 0.42)) * sunBreath;
        float gLum = clamp(winGlow * rt.z, 0.30, 0.98);
        float gWarm = smoothstep(0.38, 0.84, rt.w);
        float gCool = smoothstep(0.62, 0.16, rt.w);

        sgDark = mix(sgDark, stoneRim, rt.y);
        saDark = mix(saDark, 0.14, rt.y);
        sc2Dark *= 1.0 - rt.y;
        slampDark *= 1.0 - rt.y;
        shDark *= 1.0 - rt.y;
        skDark = mix(skDark, 0.86, rt.y);

        sgDark = mix(sgDark, gLum, rt.x);
        saDark = mix(saDark, clamp(0.58 + 0.42 * (1.0 - gWarm), 0.0, 1.0), rt.x);
        sc2Dark = mix(sc2Dark, gCool * 0.92, rt.x);
        slampDark = mix(slampDark, gWarm * 0.96, rt.x);
        shDark = mix(shDark, clamp(0.56 * (1.0 - rw * 0.40) * rt.z, 0.0, 0.80), rt.x);
        skDark *= 1.0 - rt.x;
        float rimB = exp(-max(rw - 1.06, 0.0) * 10.0) * smoothstep(1.04, 1.09, rw) * 0.24 * rayK;
        sgDark += rimB;
        slampDark = max(slampDark, rimB * 0.72);
    }

    // --- 6) DRIFTING GOLDEN DUST MOTES SUSPENDED IN THE SUNBEAMS (kp[5]) ---
    if (dustK > 0.01 && inBeam > 0.04) {
        vec2 ms = q * 6.4 + vec2(-0.025 * T, -0.048 * T);
        vec2 mc = floor(ms), mf = fract(ms);
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
            vec2 k = vec2(float(i), float(j)), id = mod(mc + k, 251.0);
            float h = h3(id + 3.7);
            if (h > dustK * 0.42) continue;
            vec2 o = 0.20 + 0.60 * vec2(h3(id + 1.1), h3(id + 8.3))
                   + 0.09 * vec2(sin(T * 0.55 + 20.0 * h), cos(T * 0.46 + 15.0 * h));
            float d = length(mf - k - o);
            float mote = exp(-d * d * 210.0) * inBeam * (0.45 + 0.55 * sin(T * 1.4 + 40.0 * h)) * dustK;
            sgDark = clamp(sgDark + 0.82 * mote, 0.0, 0.98);
            slampDark = max(slampDark, 0.90 * mote);
            shDark = max(shDark, 0.72 * mote);
        }
    }

    // --- 7) LIGHT PAGE: SUNLIT LIMESTONE NAVE, SCULPTED COLUMNS, BOTH AMBER & AMETHYST/SAPPHIRE STAINED GLASS! ---
    float wallL = clamp(0.06 + 0.06 * stoneTone + 0.14 * mortarW + 0.16 * colCastShad + 0.14 * archMold, 0.012, 0.40);
    // Cool/violet projected stained-glass patches deepen g cleanly on white limestone so BOTH warm gold & cool violet projections shine!
    float coolProjWash = projLight * (coolP + 0.65 * midP) * 0.44 + airBeam * (1.0 - beamWarm) * 0.12;
    float colL  = clamp(0.14 + 0.36 * (1.0 - colLit * (0.70 + 0.30 * colFlute)) * colDepth, 0.04, 0.58);
    float sgLight = mix(wallL, colL, colMask);
    sgLight = clamp(sgLight + coolProjWash, 0.015, 0.72);
    float shLight = 0.14 * colMask * (1.0 - colLit);
    float slampLight = clamp(warmCast * 0.82, 0.0, 0.90);
    float sc2Light = clamp(coolCast * 0.86, 0.0, 0.88);
    float saLight = clamp(0.10 + 0.78 * midCast + 0.72 * coolCast + 0.30 * airBeam, 0.0, 0.92);
    if (rw < 1.15) {
        vec4 rtL = cathedralRose(w, N, u / R, 0.0);
        sgLight = mix(sgLight, 0.88, rtL.y);
        shLight = mix(shLight, 0.78, rtL.y);
        slampLight *= 1.0 - rtL.y;
        sc2Light *= 1.0 - rtL.y;
        float gWarmL = smoothstep(0.38, 0.84, rtL.w);
        float gCoolL = smoothstep(0.62, 0.16, rtL.w);
        // On light paper, cool amethyst/sapphire panes need rich g (0.50..0.66) so they glow jewel-toned beside amber gold!
        float paneG = mix(0.56 - 0.14 * rtL.z, 0.12 + 0.14 * (1.0 - rtL.z), gWarmL);
        sgLight = mix(sgLight, paneG, rtL.x);
        saLight = mix(saLight, clamp(0.75 + 0.25 * (1.0 - gWarmL), 0.0, 1.0), rtL.x);
        slampLight = mix(slampLight, gWarmL * 0.92, rtL.x);
        sc2Light = mix(sc2Light, gCoolL * 0.90, rtL.x);
    }

    g = mix(sgDark, sgLight, lightPage);
    a = clamp(mix(saDark, saLight, lightPage) * mix(1.35, 0.6, peak), 0.0, 1.0);
    c2 = clamp(mix(sc2Dark, sc2Light, lightPage), 0.0, 0.92);
    hot = clamp(mix(shDark, shLight, lightPage), 0.0, 0.86);
    ink = clamp(mix(skDark, 0.24 * smoothstep(0.50, 0.88, sgLight), lightPage), 0.0, 0.90);
    lamp = clamp(mix(slampDark, slampLight, lightPage), 0.0, 0.96);
    wh = 0.92;
}
`;

