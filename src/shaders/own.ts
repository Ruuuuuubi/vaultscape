import { COMMON_HEAD } from "./common";

/* Your own picture or video. The program places it: uv is the way from a
 * canvas pixel to a point of the picture, see place() in media.ts. */
export const OWN_FRAGMENT = `${COMMON_HEAD}
uniform sampler2D tex;
uniform mat3 uv;
uniform float tile, ready;
uniform vec2 blurR;   // the radius of the blur, in parts of the picture
// A see-through part of the picture shows the page.
vec3 at(vec2 p) { vec4 c = texture2D(tex, tile > 0.5 ? fract(p) : clamp(p, 0.0, 1.0)); return c.rgb + base * (1.0 - c.a); }
void main() {
    vec2 rp0 = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) - org;
    bool inRoot = rp0.x >= 0.0 && rp0.y >= 0.0 && rp0.x < ref.x && rp0.y < ref.y;
    if (side > 0.0 && inRoot) { gl_FragColor = vec4(0.0); return; }
    vec2 rp = parallaxRp(rp0);
    vec2 p = (uv * vec3(rp, 1.0)).xy;
    vec3 c = at(p);
    if (blurR.x + blurR.y > 0.0) {
        // Points in a spiral, so that no direction shows.
        c = vec3(0.0);
        float sum = 0.0;
        for (int i = 0; i < 32; i++) {
            float k = (float(i) + 0.5) / 32.0, r = sqrt(k), an = 2.399963 * float(i), w = exp(-2.0 * k);
            c += w * at(p + r * vec2(cos(an), sin(an)) * blurR);
            sum += w;
        }
        c /= sum;
    }
    c = clamp((c - 0.5) * kp[5] + 0.5, 0.0, 1.0);
    float light = dot(c, vec3(0.299, 0.587, 0.114));
    c = clamp(mix(vec3(light), c, kp[6]), 0.0, 1.0);
    // Colour strength: the picture in one colour, dark to light.
    vec3 acc = accentAt(rp);
    c = mix(c, light < 0.5 ? acc * 2.0 * light : mix(acc, vec3(1.0), 2.0 * light - 1.0), green);
    if (dith > 0.5) c = floor(c * 4.0 + bayer(rp0)) / 4.0;
    // Beside the picture is the plain page.
    vec2 o = abs(p - 0.5);
    float on = ready * (tile > 0.5 ? 1.0 : step(max(o.x, o.y), 0.5));
    vec3 col = mix(base, c, bright * on);
    if (side > 0.0) {
        gl_FragColor = panel(col, side * 0.6 * clamp(1.2 * length(col - base), 0.0, 1.0));
        return;
    }
    col = finishCol(col, rp0, acc, grainAt(rp0));
    float m = 1.0 - smoothstep(halfW, halfW + fade, abs(rp0.x - ref.x * 0.5));
    col = mix(col, base, 0.8 * dim * m);
    gl_FragColor = vec4(mix(base, shaded(col, rp0), vis), 1.0);
}`;
