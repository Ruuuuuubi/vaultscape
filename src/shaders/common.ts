/* The small hash h3() is "Hash without Sine" by David Hoskins, MIT licence.
 * The even noise in bayer() is interleaved gradient noise by Jorge Jimenez. */

/* The darkness, film grain, living atmospheres and interactive aura options.
 * All styles share them. shadeC is black, or white on a light theme. */
export const SHADE = `
uniform float darkAll, darkText, darkEdge, darkSide;
uniform float grain, reactMode, reactStr, atmos, atmosStr, keyPulse;
uniform vec2 mouse;
uniform vec3 shadeC, ripple;
uniform vec4 focusInfo;
vec3 shaded(vec3 col, vec2 rp) {
    // 1 behind the text, 0 beside it, with a wide edge: black shows an edge soon.
    float text = 1.0 - smoothstep(halfW - 0.6 * fade, halfW + 2.4 * fade, abs(rp.x - ref.x * 0.5));
    float edge = smoothstep(0.45, 1.35, length(2.0 * rp / ref - 1.0));
    col = mix(col, shadeC, 1.0 - (1.0 - 0.95 * darkAll) * (1.0 - 0.85 * darkText * text) * (1.0 - 0.90 * darkEdge * edge));
    return col;
}
// Optional subtle 2.5D parallax shift from pointer position.
vec2 parallaxRp(vec2 rp) {
    if (reactMode > 1.5 && mouse.x >= 0.0 && side <= 0.0) {
        rp += (mouse - 0.5) * ref.y * 0.045 * reactStr;
    }
    return rp;
}
// The canvas over the side panels: the picture on top of a dark, see-through layer.
vec4 panel(vec3 col, float al) {
    float d = 0.6 * darkSide * (1.0 - al);
    return vec4(col * al + shadeC * d, al + d);
}
`;

/* Shared dither, hash, noise and multi-colour harmony helpers used by every
 * shader (COMMON_HEAD, TOPO_FRAGMENT, WAVES_FRAGMENT and OWN_FRAGMENT). */
export const SHADER_UTILS = `
// pow(x, 2.0) is not defined for a negative x. This is.
float pow2(float x) { return x * x; }
uniform float ribW, cOn, harm;
uniform vec3 contra, contra2;
float b2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
// Dither modes. bayer() gives the threshold 0..1 of each dot
// for the selected mode, so every style gets every mode.
float h3(vec2 a) { vec3 q = fract(vec3(a.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float bayer4(vec2 a) { return b2(0.5 * a) * 0.25 + b2(a); }
float bayer(vec2 a) {
    a = floor(a);
    if (dmode < 0.5) return bayer4(a);                                  // Bayer 4x4
    if (dmode < 1.5) return bayer4(0.5 * a) * 0.25 + b2(a);             // Bayer 8x8
    if (dmode < 2.5) return h3(a + 0.37);                               // grain
    if (dmode < 3.5) return fract(52.9829189 * fract(dot(a, vec2(0.06711056, 0.00583715))));   // blue noise
    if (dmode < 4.5) {                                                  // halftone, 45 degrees
        vec2 q = mat2(0.7071, 0.7071, -0.7071, 0.7071) * (a + 0.5) / 5.0;
        return clamp(1.0 - length(fract(q) - 0.5) * 1.414, 0.0, 0.999);
    }
    // lines: the profile alone gave only 2 steps and flat bands
    return clamp(0.75 * (1.0 - abs(fract((a.y + 0.5) / 6.0) - 0.5) * 2.0) + 0.25 * bayer4(a), 0.0, 0.999);
}
float vn(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    return mix(mix(h3(i), h3(i + vec2(1.0, 0.0)), u.x), mix(h3(i + vec2(0.0, 1.0)), h3(i + vec2(1.0, 1.0)), u.x), u.y);
}
// Multi-colour harmony across large, slow regions of the pane.
vec3 accentAt(vec2 rp) {
    float h = max(harm, cOn);
    if (h < 0.5) return accent;
    vec2 q = rp / max(ref.y, 1.0) * 1.8 + vec2(0.011, 0.007) * t;
    float r = 0.65 * vn(q) + 0.35 * vn(q * 2.1 + 5.3);
    if (harm < 1.5) return mix(accent, contra, smoothstep(0.38, 0.62, r));
    vec2 q2 = rp / max(ref.y, 1.0) * 1.45 - vec2(0.008, 0.012) * t + vec2(7.3, 4.1);
    float r2 = 0.65 * vn(q2) + 0.35 * vn(q2 * 2.0 + 2.7);
    if (harm < 2.5) {
        vec3 ab = mix(accent, contra, smoothstep(0.36, 0.64, r));
        return mix(ab, contra2, smoothstep(0.46, 0.74, r2));
    }
    // Aurora prismatic shimmer: flows smoothly across accent, c1 and c2.
    float wave = 0.5 + 0.5 * sin(r * 5.2 + r2 * 3.1 + 0.12 * t);
    vec3 ab = mix(accent, contra, smoothstep(0.20, 0.80, wave));
    return mix(ab, contra2, smoothstep(0.32, 0.78, r2));
}
float grainAt(vec2 rp) {
    return h3(floor(rp) + fract(t * 3.7) * 19.3);
}
// Universal Living Atmosphere overlay composited cleanly onto any shader or photo.
vec3 atmosLayer(vec3 col, vec2 rp, vec3 acc, float lightPage) {
    if (atmos < 0.5 || atmosStr <= 0.001) return col;
    float at = t;
    vec2 uv = rp / max(ref, vec2(1.0));
    vec2 q = rp / max(ref.y, 1.0);
    float s = atmosStr;
    if (atmos < 1.5) {
        // 1: Warm fireflies & luminous floating motes (2 parallax layers, zero cell clipping)
        float glow = 0.0;
        for (int i = 0; i < 2; i++) {
            float fi = float(i);
            float n = i == 0 ? 6.5 : 12.0;
            vec2 p = q * n + vec2(sin(at * 0.16 + fi * 2.1) * 0.45, at * (0.12 + 0.07 * fi));
            vec2 id = floor(p), f = fract(p);
            float h = h3(id + fi * 31.7);
            if (h < 0.34) {
                vec2 o = 0.34 + 0.32 * vec2(h3(id + 3.1), h3(id + 8.9)) + 0.10 * vec2(sin(at * 0.55 + h * 19.0), cos(at * 0.48 + h * 23.0));
                float d = length(f - o);
                float blink = 0.38 + 0.62 * pow(0.5 + 0.5 * sin(at * (1.1 + h * 1.4) + h * 47.0), 1.6);
                glow += (exp(-d * d * 55.0) * 0.88 + exp(-d * d * 20.0) * 0.24) * blink * (i == 0 ? 1.0 : 0.62);
            }
        }
        vec3 moteC = mix(acc, mix(vec3(1.0, 0.93, 0.72), acc * 0.55, lightPage), 0.48);
        return mix(col, moteC, clamp(glow * 0.72 * s, 0.0, 0.82));
    }
    if (atmos < 2.5) {
        // 2: Seamless slanted falling rain streaks (3 staggered depth layers)
        float rain = 0.0;
        vec2 sq = vec2(q.x + q.y * 0.19, q.y);
        for (int i = 0; i < 3; i++) {
            float fi = float(i);
            vec2 sc = i == 0 ? vec2(26.0, 3.2) : (i == 1 ? vec2(34.0, 4.1) : vec2(46.0, 5.2));
            vec2 p = sq * sc - vec2(fi * 3.7, at * (3.0 + 1.3 * fi) + fi * 1.9);
            vec2 id = floor(p), f = fract(p);
            float h = h3(id + fi * 19.3);
            if (h < 0.30) {
                float ox = 0.22 + 0.56 * h3(id + 5.7);
                float dx = abs(f.x - ox) * (18.0 + 4.0 * fi);
                float tail = smoothstep(0.06, 0.76, f.y) * smoothstep(0.96, 0.76, f.y);
                rain += exp(-dx * dx * 2.5) * tail * (0.50 - 0.11 * fi);
            }
        }
        vec3 rainC = mix(mix(vec3(0.84, 0.92, 1.0), acc, 0.35), mix(vec3(0.24, 0.32, 0.42), acc * 0.5, 0.4), lightPage);
        return mix(col, rainC, clamp(rain * 0.65 * s, 0.0, 0.55));
    }
    if (atmos < 3.5) {
        // 3: Delicate 3-layer parallax winter snow (crisp fine crystals, zero foggy blobs)
        float snow = 0.0;
        for (int i = 0; i < 3; i++) {
            float fi = float(i);
            float n = 10.0 + fi * 8.0;
            vec2 p = q * n + vec2(sin(at * (0.24 - 0.04 * fi) + q.y * 2.2 + fi * 1.9) * 0.35, -at * (0.36 - 0.07 * fi));
            vec2 id = floor(p), f = fract(p);
            float h = h3(id + fi * 43.1);
            if (h < 0.28) {
                vec2 o = 0.24 + 0.52 * vec2(h3(id + 4.3), h3(id + 11.1));
                float r = mix(0.068, 0.036, fi * 0.5);
                float d = length(f - o);
                snow += (1.0 - smoothstep(r * 0.28, r, d)) * (0.55 - 0.13 * fi);
            }
        }
        vec3 snowC = mix(vec3(0.95, 0.98, 1.0), mix(acc * 0.5, vec3(0.35, 0.42, 0.52), 0.5), lightPage);
        return mix(col, snowC, clamp(snow * 0.68 * s, 0.0, 0.58));
    }
    if (atmos < 4.5) {
        // 4: Crisp pinpoint starlight & delicate diamond twinkle (zero blurry cotton-balls)
        float st = 0.0;
        for (int i = 0; i < 2; i++) {
            float fi = float(i);
            float n = i == 0 ? 36.0 : 62.0;
            vec2 p = q * n + vec2(at * 0.015 * (fi + 1.0), 0.0);
            vec2 id = floor(p), f = fract(p);
            float h = h3(id + fi * 29.3);
            if (h < 0.16) {
                vec2 o = 0.24 + 0.52 * vec2(h3(id + 2.7), h3(id + 9.4));
                vec2 d = f - o;
                float tw = 0.38 + 0.62 * pow(0.5 + 0.5 * sin(at * (1.5 + h * 2.8) + h * 60.0), 2.5);
                float core = exp(-dot(d, d) * 1500.0);
                float glint = (exp(-abs(d.x) * 85.0) * exp(-abs(d.y) * 16.0) + exp(-abs(d.y) * 85.0) * exp(-abs(d.x) * 16.0)) * step(0.11, h) * 0.22;
                st += (core + glint) * tw * (i == 0 ? 0.92 : 0.55);
            }
        }
        vec3 stC = mix(mix(vec3(1.0), acc, 0.28), acc * 0.42, lightPage);
        return mix(col, stC, clamp(st * 0.80 * s, 0.0, 0.78));
    }
    if (atmos < 5.5) {
        // 5: Volumetric diagonal cathedral sunbeams
        float beamX = uv.x * 1.15 - uv.y * 0.52;
        float n1 = vn(vec2(beamX * 5.2 + at * 0.028, 1.7));
        float n2 = vn(vec2(beamX * 11.5 - at * 0.019, 4.3));
        float shafts = pow(clamp(0.55 * n1 + 0.45 * n2, 0.0, 1.0), 2.2);
        float falloff = exp(-uv.y * 1.35) * smoothstep(0.0, 0.22, uv.x + 0.15) * smoothstep(1.15, 0.15, uv.x);
        vec3 rayC = mix(mix(acc, vec3(1.0, 0.95, 0.84), 0.55), mix(vec3(1.0, 0.97, 0.88), acc, 0.25), lightPage);
        return mix(col, rayC, clamp(shafts * falloff * 0.48 * s, 0.0, 0.45));
    }
    if (atmos < 6.5) {
        // 6: Crisp retro CRT scanlines & subtle rolling phosphor sweep
        float scan = 0.5 + 0.5 * sin(rp.y * 2.0944);
        float sweep = exp(-pow2(fract(uv.y - at * 0.06) - 0.5) * 140.0) * 0.06 * s;
        float vig = smoothstep(0.55, 1.35, length(uv * 2.0 - 1.0)) * 0.22 * s;
        col *= 1.0 - (0.16 * s * scan + vig * (1.0 - 0.65 * lightPage));
        col += mix(acc, vec3(1.0), 0.25) * sweep * (1.0 - 0.6 * lightPage);
        return clamp(col, 0.0, 1.0);
    }
    // 7: Cinematic optical mist & anamorphic edge sheen
    float edgeGlow = pow(1.0 - clamp(abs(uv.y - 0.5) * 2.0, 0.0, 1.0), 0.35);
    float sheen = (1.0 - edgeGlow) * (0.55 + 0.45 * vn(vec2(uv.x * 2.4 + at * 0.04, uv.y * 1.6)));
    vec3 mistC = mix(mix(acc, contra, 0.38), mix(vec3(1.0), acc, 0.2), lightPage);
    return mix(col, mistC, clamp(sheen * 0.32 * s, 0.0, 0.30));
}
// Living atmosphere, pointer aura, click ripple, typing pulse & film grain.
vec3 finishCol(vec3 col, vec2 rp, vec3 acc, float gHash) {
    float lightPage = step(0.5, dot(base, vec3(0.3333)));
    if (side <= 0.0) {
        col = atmosLayer(col, rp, acc, lightPage);
    }
    if ((reactMode > 0.5 && reactMode < 1.5 || reactMode > 2.5) && mouse.x >= 0.0 && side <= 0.0) {
        vec2 md = (rp / ref - mouse) * vec2(ref.x / max(ref.y, 1.0), 1.0);
        float aura = exp(-dot(md, md) * 6.5) * 0.22 * reactStr;
        col = mix(col, mix(acc, vec3(1.0), 0.22 * (1.0 - lightPage)), aura * mix(1.0, 0.45, lightPage));
    }
    if (ripple.z > 0.001 && ripple.z < 1.0 && side <= 0.0) {
        vec2 rd = (rp / ref - ripple.xy) * vec2(ref.x / max(ref.y, 1.0), 1.0);
        float d = length(rd);
        float rad = ripple.z * 0.52;
        float ring = exp(-pow2((d - rad) / 0.016)) + 0.45 * exp(-pow2((d - rad * 0.72) / 0.012));
        float env = (1.0 - ripple.z) * (1.0 - ripple.z) * smoothstep(0.0, 0.06, ripple.z);
        col = mix(col, mix(acc, vec3(1.0), 0.35 * (1.0 - lightPage)), clamp(ring * env * 0.36 * max(reactStr, 0.35), 0.0, 0.42));
    }
    if (keyPulse > 0.001 && side <= 0.0) {
        float edge = smoothstep(0.30, 1.25, length(2.0 * rp / max(ref, vec2(1.0)) - 1.0));
        vec3 pC = mix(acc, vec3(1.0), 0.18 * (1.0 - lightPage));
        col = mix(col, pC, clamp((0.03 + 0.14 * edge) * keyPulse * mix(1.0, 0.5, lightPage), 0.0, 0.22));
    }
    // Optional Focus / Pomodoro ambient aura (progress hairline + restorative break shift)
    if (focusInfo.y > 0.5 && side <= 0.0) {
        vec2 fuv = rp / max(ref, vec2(1.0));
        float isBreak = step(1.5, focusInfo.y);
        vec3 focusC = mix(acc, vec3(0.95, 0.78, 0.48), isBreak * 0.72);
        if (focusInfo.z > 0.5) {
            float fEdge = smoothstep(0.45, 1.32, length(fuv * 2.0 - 1.0));
            float breath = 0.65 + 0.35 * focusInfo.w;
            col = mix(col, focusC, clamp(fEdge * mix(0.08, 0.18, isBreak) * breath * mix(1.0, 0.45, lightPage), 0.0, 0.22));
        }
        if (focusInfo.z < 0.5 || focusInfo.z > 1.5) {
            float topBar = (1.0 - smoothstep(1.2, 3.2, rp.y)) * step(fuv.x, focusInfo.x);
            float head = exp(-length(vec2((fuv.x - focusInfo.x) * ref.x, rp.y - 1.5)) * 0.16) * 0.75;
            vec3 barC = mix(focusC, vec3(1.0), 0.38 * (1.0 - lightPage));
            col = mix(col, barC, clamp((topBar * 0.78 + head * 0.55), 0.0, 0.90));
        }
    }
    if (grain > 0.001) {
        col = clamp(col + (gHash - 0.5) * 0.085 * grain, 0.0, 1.0);
    }
    return col;
}
`;

/* The common part of all other styles. Each style gives only a field()
 * function: a grey level g (0..1) and an accent amount a (0..1) for each
 * pixel. The common part does the dither, the colours, the side panels and
 * the calm area, the same way for each style. */
export const COMMON_HEAD = `precision highp float;
uniform vec2 res, org, ref;
uniform float t, dens, bright, green, dim, halfW, fade, side, peak, dith, dmode;
uniform float vis;   // Visibility: 0 is the plain page
uniform float kp[10];   // the own sliders of the style, see STYLE_PARAMS
uniform vec3 base, accent;
${SHADE}${SHADER_UTILS}
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
// A field can set these two. c2: the amount of the contrast
// colour. vivid: 1 gives strong colours (Mesh gradient).
float c2 = 0.0, vivid = 0.0, ownC = 0.0;   // ownC: the field places the contrast colour itself
float ink = 0.0, hot = 0.0, wh = 0.72;                // new styles: darker than the background, and white-hot
float lamp = 0.0;                                     // the warm light of a lamp or a fire, in every theme colour
float fbm(vec2 p) {
    float h = 0.0, a = 0.5;
    mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
    for (int i = 0; i < 4; i++) { h += a * noise(p); p = m * p; a *= 0.5; }
    return h / 0.9375;
}
// A line on each whole value of v. gpx is the change of v per pixel.
// With dither the line is a wide, soft band, as in Topographic.
float contour(float v, float gpx) {
    float d = abs(fract(v - 0.5) - 0.5) / max(gpx, 1e-5);
    return dith > 0.5 ? 1.0 - smoothstep(0.4, 3.2, d) : 1.0 - smoothstep(0.3, 1.15, d);
}
`;

export const COMMON_MAIN = `
void main() {
    vec2 rp0 = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) - org;
    bool inRoot = rp0.x >= 0.0 && rp0.y >= 0.0 && rp0.x < ref.x && rp0.y < ref.y;
    if (side > 0.0 && inRoot) { gl_FragColor = vec4(0.0); return; }
    vec2 rp = parallaxRp(rp0);
    float px = dens / ref.y;                 // map units per pixel
    float g = 0.0, a = 0.0;
    field(rp, rp * px, px, g, a);
    g = clamp(g, 0.0, 1.0);
    a = clamp(a, 0.0, 1.0);
    c2 = clamp(c2, 0.0, 1.0);
    float hasHarm = max(cOn, harm);
    if (hasHarm < 0.5) { a = max(a, c2); c2 = 0.0; }   // contrast colour off: all accent
    float warm = pow(clamp(lamp, 0.0, 1.0), 2.2);   // orange for a weak lamp, pale yellow for a strong one
    if (dith > 0.5) {
        float b = bayer(rp0);
        g = floor(g * 3.0 + b) / 3.0;
        bool useC = c2 > a;
        a = (!useC && a > b) ? 1.0 : 0.0;
        c2 = (useC && c2 > b) ? 1.0 : 0.0;
        ink = clamp(ink, 0.0, 1.0) > b ? 1.0 : 0.0;
        // A trace of light gives no dots. Without the limit, single dots covered the whole page.
        hot = clamp((hot - 0.06) / 0.94, 0.0, 1.0) > b ? 1.0 : 0.0;
        lamp = clamp((lamp - 0.06) / 0.94, 0.0, 1.0) > b ? 1.0 : 0.0;
    }
    float lightPage = step(0.5, dot(base, vec3(0.3333)));
#ifdef FRESH
    // On a light theme the picture is drawn darker than the page.
    float amt = min(1.0, 1.7 * bright);
    vec3 grey = base + vec3(mix(0.42, -0.42, lightPage) * bright * g);
#else
    vec3 grey = base + vec3(mix(0.30, -0.32, lightPage) * bright * g);
#endif
    float gk = vivid > 0.5 ? min(1.0, 0.45 + 1.6 * green) : green;
    vec3 acc = ownC > 0.5 ? accent : accentAt(rp);
    vec3 col = mix(grey, mix(grey, acc, gk), a);
    col = mix(col, mix(grey, contra, gk), c2);
#ifdef FRESH
    // The accent takes the light of the picture, or it lies on it as a flat
    // patch. Then the white-hot part, and the part darker than the page.
    vec3 tone = mix(acc, contra, c2 > a ? 1.0 : 0.0);
    col = mix(base, mix(grey, mix(base, mix(tone, tone * 0.55, lightPage), amt), gk * max(a, c2)), smoothstep(0.0, 0.95, g));
    col = mix(col, mix(mix(tone, vec3(1.0), wh), tone * 0.35, lightPage), clamp(hot, 0.0, 1.0) * amt * mix(0.35 + 0.65 * gk, 1.0, smoothstep(0.72, 0.93, wh)));
    col = mix(col, base * mix(0.30, 0.86, lightPage), clamp(ink, 0.0, 1.0) * amt * 0.9);
    col = mix(col, mix(mix(vec3(0.95, 0.44, 0.15), vec3(1.0, 0.88, 0.62), warm), vec3(0.90, 0.58, 0.24), lightPage), clamp(lamp, 0.0, 1.0) * amt * 0.95);
    vivid = 0.0;
#endif
    // Vivid: the colour fades into the background with the light, or the
    // blobs showed as flat discs.
    col = base + (col - base) * (vivid > 0.5 ? smoothstep(0.0, 0.75, g) : 0.85);   // 0.85: the contrast of the dither style

    if (side > 0.0) {
        float al = side * 0.6 * clamp(max(g - 0.2, 0.0) * 1.25 + a * 0.5, 0.0, 1.0);
        gl_FragColor = panel(col, al);
        return;
    }
    col = finishCol(col, rp0, acc, grainAt(rp0));
    float m = 1.0 - smoothstep(halfW, halfW + fade, abs(rp0.x - ref.x * 0.5));
    col = mix(col, base, 0.8 * dim * m);
    gl_FragColor = vec4(mix(base, shaded(col, rp0), vis), 1.0);
}`;

/* The shared helpers of the newer styles. Each of these has its own sliders
 * (STYLE_PARAMS), which arrive in the shader as kp[0], kp[1] and so on.
 * A field can also set: ink (0..1, darker than the background) and hot
 * (0..1, the accent goes to white). */
export const FRESH_HEAD = `
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float unit() { return min(ref.x, ref.y); }
// The position from an object at (x, y) of the pane, y up, turned by roll degrees.
vec2 obj(vec2 rp, float x, float y, float roll) {
    vec2 q = rot(radians(roll)) * ((rp - ref * vec2(x, y)) / unit());
    return vec2(q.x, -q.y);
}
// Small still stars that twinkle. q in units, u = units per canvas pixel.
float sky(vec2 q, float u, float amt) {
    float s = 0.0;
    for (int i = 0; i < 2; i++) {
        float n = i == 0 ? 34.0 : 17.0;
        vec2 c = floor(q * n), f = fract(q * n);
        float h = hash(c + float(i) * 17.3 + 0.5);
        if (h < amt * 0.5) {
            vec2 o = 0.15 + 0.7 * vec2(hash(c + 3.1), hash(c + 8.7));
            float b = pow(hash(c + 5.5), 3.0);
            s += (1.0 - smoothstep(0.5, 1.2 + 1.3 * b, length(f - o) / (n * u))) * (0.30 + 0.70 * b) * (0.8 + 0.2 * sin(t * 1.3 + 90.0 * h));
        }
    }
    return s;
}
// As fbm(), with a random number that stays good for large numbers.
float fbv(vec2 p) {
    float h = 0.0, a = 0.5;
    mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
    for (int i = 0; i < 4; i++) { h += a * vn(p); p = m * p; a *= 0.5; }
    return h / 0.9375;
}
// A moon of radius r at q, with dark seas. tone: how bright it is there.
float moonDisc(vec2 q, float r, float u, out float tone) {
    vec2 p = q / r; float l = length(p);
    vec2 w = vec2(fbv(p * 2.3 + 1.7), fbv(p * 2.3 + 8.4)) - 0.5;
    p = mat2(0.80, 0.60, -0.60, 0.80) * p;
    float sea = smoothstep(0.44, 0.62, 0.55 * fbv(p * 1.5 + 0.9 * w + 5.37) + 0.45 * fbv(p.yx * 1.9 - 0.7 * w + 12.71));
    tone = (1.0 - 0.27 * sea) * (0.88 + 0.12 * sqrt(max(1.0 - l * l, 0.0))) + 0.07 * (fbv(p * 6.0) - 0.5);
    return smoothstep(r + u, r - u, length(q));
}
// A thin line where d (in canvas pixels) is 0, w pixels wide.
float ln(float d, float w) { return 1.0 - smoothstep(0.5 * w, 0.5 * w + 1.0, abs(d)); }
float lw() { return dith > 0.5 ? 1.6 : max(1.0, ref.y / 900.0); }
`;

/* Helpers for the nebulae: fine gas and near stars. */
/* ---- Third set: nebulae (version 1.5.0) ---- */
export const NEB_HEAD = `
float fb6(vec2 p) {
    float h = 0.0, a = 0.5;
    mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
    for (int i = 0; i < 6; i++) { h += a * noise(p); p = m * p; a *= 0.5; }
    return h / 0.984;
}
// Near stars with a small cross of light. q in units of the pane.
float near(vec2 q, float amt) {
    float s = 0.0;
    vec2 c = floor(q * 3.2), f = fract(q * 3.2);
    for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
        vec2 k = vec2(float(i), float(j)), id = c + k;
        float h = hash(id + 16.5);
        if (h > 0.30 * amt) continue;
        vec2 o = (f - k - 0.15 - 0.7 * vec2(hash(id + 1.5), hash(id + 2.5))) / 3.2;
        float b = (0.30 + 0.70 * hash(id + 3.5)) * (0.9 + 0.1 * sin(t + 30.0 * h)), d = length(o);
        s += b * (exp(-d / 0.0028) + 0.30 * exp(-abs(o.x) / 0.0011) * exp(-abs(o.y) / 0.015) + 0.30 * exp(-abs(o.y) / 0.0011) * exp(-abs(o.x) / 0.015) + 0.05 * exp(-d / 0.02));
    }
    return s;
}
`;

/* 3D noise, for pictures on a ball. */
export const NOISE_3D = `
float n3(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    vec2 o = i.xy + i.z * vec2(37.0, 17.0), q = o + vec2(37.0, 17.0), e = vec2(1.0, 0.0);
    return mix(mix(mix(h3(o), h3(o + e), f.x), mix(h3(o + e.yx), h3(o + 1.0), f.x), f.y),
               mix(mix(h3(q), h3(q + e), f.x), mix(h3(q + e.yx), h3(q + 1.0), f.x), f.y), f.z);
}
float fb3(vec3 p) {
    float h = 0.0, am = 0.5;
    for (int i = 0; i < 5; i++) { h += am * n3(p); p = p * 2.03 + vec3(1.7, 9.2, 4.1); am *= 0.5; }
    return h / 0.96875;
}
`;
