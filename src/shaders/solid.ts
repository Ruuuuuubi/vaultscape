/* Scenes with real 3D objects. A ray goes from each pixel into the picture
 * until it meets a surface. The surface then gets light, shadow and snow.
 * Each object has a small box round it, so the rest of the page costs nothing. */
import { NOISE_3D } from "./common";

const MARCH = `
float map(vec3 p);
float smin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
float box(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
float cap(vec3 p, vec3 a0, vec3 b0, float r) { vec3 q = p - a0, e = b0 - a0; return length(q - e * clamp(dot(q, e) / dot(e, e), 0.0, 1.0)) - r; }
vec3 nrm(vec3 p, float e) {
    vec2 k = vec2(1.0, -1.0);
    return normalize(k.xyy * map(p + k.xyy * e) + k.yyx * map(p + k.yyx * e) + k.yxy * map(p + k.yxy * e) + k.xxx * map(p + k.xxx * e));
}
// x: the way to the surface. y: how much of the pixel (size b) it fills.
vec2 march(vec3 ro, vec3 rd, float far, float b) {
    float s = 0.0, best = 9.0, at = 0.0;
    for (int i = 0; i < 72; i++) {
        float d = map(ro + rd * s);
        if (d < best) { best = d; at = s; }
        if (d < 0.25 * b || s > far) break;
        s += d;
    }
    return vec2(at, 1.0 - smoothstep(0.25 * b, 1.1 * b, best));
}
// A camera without perspective: turned by yaw, and looking down by pitch.
void look(float yaw, float pitch, out vec3 rt, out vec3 up, out vec3 fw) {
    fw = vec3(-sin(yaw) * cos(pitch), -sin(pitch), cos(yaw) * cos(pitch));
    rt = vec3(cos(yaw), 0.0, sin(yaw)); up = cross(fw, rt);
}
`;

/* A spruce with hanging branches. */
export const SPRUCE = `
// d.y goes from the tip (0) to the ground (1). x: the tree, y: snow on the branches.
vec2 spruce(vec2 d, float sd, float b) {
    if (d.y < -0.02 || d.y > 1.04 || abs(d.x) > 0.34) return vec2(0.0);
    float sd2 = sd + 11.0 * step(0.0, d.x), y = d.y - 0.42 * abs(d.x) + 0.016 * (vn(vec2(d.x * 38.0 + sd, d.y * 6.0)) - 0.5) + 0.014 * (vn(vec2(d.x * 170.0, sd)) - 0.5);
    float k = y * 11.0 + 0.5 * h3(vec2(sd2, 1.0)) + 0.35 * sin(5.0 * y + sd2), k2 = y * 17.0 + h3(vec2(sd2, 2.0)), f = fract(k), f2 = fract(k2);
    float env = 0.006 + 0.225 * pow(max(y, 0.0), 0.84);
    float w = max(env * (0.45 + 0.55 * f) * (0.72 + 0.46 * h3(vec2(floor(k), sd2))), env * (0.40 + 0.50 * f2) * (0.70 + 0.50 * h3(vec2(floor(k2), sd2 + 3.0))));
    w += (0.004 + 0.022 * y) * (vn(vec2(d.x * 90.0, d.y * 150.0) + sd) - 0.5);
    float m = smoothstep(b, -b, abs(d.x) - w) * step(0.0, y) * smoothstep(0.965, 0.935, y);
    m = max(m, smoothstep(b, -b, abs(d.x) - 0.013) * step(0.5, d.y) * step(d.y, 1.03));
    float cap2 = f + 0.75 * (vn(vec2(d.x * 44.0 + sd * 3.0, d.y * 22.0)) - 0.5) + 0.20 * (vn(vec2(d.x * 120.0, d.y * 90.0)) - 0.5);
    float snow = smoothstep(0.46, 0.30, cap2) * (0.55 + 0.45 * smoothstep(0.30, 0.0, f)) * (0.55 + 0.45 * smoothstep(0.10, -0.12, d.x));
    return vec2(m, snow * m);
}
// A row of spruces on the line ground. n: trees per unit, h: their height.
vec2 spruces(vec2 q, float ground, float n, float h, float sd, float u) {
    vec2 o = vec2(0.0); float x = q.x * n, c = floor(x);
    for (int i = -1; i <= 1; i++) {
        float id = c + float(i), hh = h * (0.45 + 0.55 * h3(vec2(id, sd)));
        vec2 s = spruce(vec2((x - id - 0.15 - 0.7 * h3(vec2(id, sd + 4.0))) / n, q.y - ground + hh) / hh, id * 1.7 + sd, u / hh);
        o = mix(o, s, s.x);
    }
    return o;
}
`;

/* The moon behind a scene, with its dark seas. q: from the centre, r: the radius. */

/* Three curtains of northern lights. Returns x: light, y: the upper part. */
export const CURTAINS = `
vec2 curtains(vec2 q, float low) {
    float au = 0.0, up = 0.0;
    for (int i = 0; i < 3; i++) {
        float fi = float(i), x = q.x * (0.85 + 0.2 * fi) + 3.7 * fi;
        float bend = fbv(vec2(x * 1.1 + 0.016 * t, 0.022 * t + 5.1 * fi));
        float d = low - 0.15 * fi + 0.42 * (bend - 0.5) - q.y;
        float ray = 0.40 + 0.60 * vn(vec2(x * 15.0 + 9.0 * bend + 0.07 * t, 0.06 * t + 9.1 * fi));
        ray *= 0.72 + 0.28 * vn(vec2(x * 47.0 + 20.0 * bend - 0.05 * t, 3.3 * fi));
        float part = smoothstep(0.22, 0.62, vn(vec2(x * 1.5 - 0.025 * t, 5.7 * fi + 0.017 * t)));
        float v = smoothstep(-0.025, 0.035, d) * exp(-max(d, 0.0) / (0.05 + 0.24 * ray)) * ray * part * (1.0 - 0.2 * fi);
        au += v; up += v * smoothstep(0.02, 0.22, d);
    }
    return vec2(au, up);
}
`;

const AURORACABIN = MARCH + SPRUCE + CURTAINS + `
float gable(float x) { return 1.44 - 0.80 * abs(x); }
vec3 parts(vec3 p) {        // walls, roof, snow
    vec2 w = abs(p.xz) - vec2(0.74, 1.00);
    float logs = 0.020 * abs(sin(p.y * 25.0));
    float wall = max(max(w.x, w.y) - logs, (p.y - gable(p.x)) * 0.75);
    // The ends of the logs cross at the corners.
    vec2 cr = abs(p.xz) - vec2(0.74, 1.00);
    wall = min(wall, max(max(max(cr.x - 0.07, cr.y - 0.07), max(-cr.x - 0.05, -cr.y - 0.05)), max(p.y - 0.70, 0.03 - 0.055 * abs(sin(p.y * 25.0)))));
    wall = min(wall, box(p - vec3(0.36, 1.30, 0.35), vec3(0.12, 0.46, 0.12), 0.01));
    float dr = (p.y - gable(p.x)) * 0.781, lim = max(abs(p.x) - 0.94, abs(p.z) - 1.20);
    float roof = max(abs(dr - 0.030) - 0.030, lim);
    float lump = 0.030 * sin(p.z * 5.0 + 1.0) * sin(p.x * 6.0) + 0.02 * sin(p.z * 11.0);
    vec2 sq = vec2(lim + 0.05, abs(dr - 0.135) - 0.045 - lump * 0.5);
    float snow = length(max(sq, 0.0)) + min(max(sq.x, sq.y), 0.0) - 0.035;
    snow = min(snow, box(p - vec3(0.36, 1.80, 0.35), vec3(0.15, 0.055, 0.15), 0.045));
    return vec3(wall, roof, snow);
}
float map(vec3 p) { vec3 d = parts(p); return max(min(d.x, min(d.y, d.z)), -p.y - 0.02) * 0.85; }
// A window with a cross. x: the glass, y: the frame.
vec2 pane(vec2 d, vec2 h, float b) {
    float e = max(abs(d.x) - h.x, abs(d.y) - h.y), glass = smoothstep(b, -b, e);
    float bars = min(smoothstep(0.012, 0.012 + 2.0 * b, abs(d.x)), smoothstep(0.012, 0.012 + 2.0 * b, abs(d.y - 0.03)));
    return vec2(glass * bars, smoothstep(b, -b, e - 0.045));
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / ref.y, wd = ref.x / ref.y;
    vec2 q = rp / ref.y;
    float st = sky(q, u, kp[1]) * smoothstep(0.75, 0.2, q.y);
    vec2 cu = curtains(q, 0.60); float au = 1.5 * kp[0] * cu.x;
    g = 0.03 + 0.12 * smoothstep(0.1, 0.8, q.y) + 0.62 * au + st * (1.0 - 0.6 * min(au, 1.0));
    a = max(0.35 * smoothstep(0.2, 0.8, q.y), min(1.0, 1.3 * au)); c2 = min(1.0, 1.4 * cu.y * kp[0]); hot = 0.25 * au * au;

    // Far mountains. Snow lies on the sides that see the light.
    float glow = kp[0] * (0.55 + 0.25 * sin(0.05 * t + 2.0 * q.x));
    float h1 = 0.72 - 0.17 * fbv(vec2(q.x * 1.7 + 3.0, 1.0)) - 0.05 * fbv(vec2(q.x * 6.0, 4.0));
    float m = smoothstep(-u, u, q.y - h1), slope = fbv(vec2(q.x * 9.0 + 5.0 * q.y, q.y * 5.0)) - fbv(vec2(q.x * 9.0 + 5.0 * q.y + 0.25, q.y * 5.0));
    float snow = smoothstep(-0.05, 0.13, slope) * smoothstep(0.17, 0.0, q.y - h1);
    g = mix(g, 0.10 + 0.17 * snow, m); a = mix(a, 0.55, m); c2 *= 1.0 - m; hot *= 1.0 - m; ink = mix(ink, 0.25 * (1.0 - snow), m);
    #define GROUND(x) (0.80 + 0.030 * sin((x) * 2.1 + 0.6) + 0.012 * sin((x) * 5.3))
    float gy = GROUND(q.x);
    // Mist between the mountains and the wood, then two rows of trees.
    float mist = exp(-pow2((q.y - gy + 0.06) / 0.05)) * m; g += 0.07 * mist * (0.6 + 0.6 * glow);
    for (int i = 0; i < 2; i++) {
        float fi = float(i);
        vec2 s = spruces(q + vec2(0.37 * fi, 0.0), gy + 0.012, 15.0 - 5.0 * fi, (0.13 + 0.06 * fi) * kp[2], 3.0 + 6.0 * fi, u);
        g = mix(g, mix(0.095, 0.05, fi) + (0.10 + 0.05 * fi) * s.y * (0.6 + 0.7 * glow), s.x); a = mix(a, 0.40, s.x); c2 *= 1.0 - s.x; hot *= 1.0 - s.x; ink = mix(ink, mix(0.20, 0.45, fi) * (1.0 - s.y), s.x);
    }
    // Snow on the ground, in soft waves.
    float s = smoothstep(-u, 2.0 * u, q.y - gy), dep = q.y - gy;
    float drift = fbv(vec2(q.x * 2.2 + 3.0 * q.y, q.y * 9.0)), edge = fbv(vec2(q.x * 2.2 + 3.0 * q.y + 0.10, q.y * 9.0 + 0.35));
    float tone = 0.20 + 0.15 * glow + 0.55 * (drift - edge) + 0.10 * exp(-dep * 26.0) - 0.13 * smoothstep(0.02, 0.22, dep);
    float spark = step(0.985, h3(floor(rp / 1.6))) * (0.5 + 0.5 * sin(t * 0.9 + 60.0 * h3(floor(rp / 1.6) + 3.0)));
    g = mix(g, tone + 0.16 * spark * glow, s); a = mix(a, 0.45 + 0.2 * glow, s); c2 *= 1.0 - s; hot *= 1.0 - s; ink *= 1.0 - s;

    // The cabin.
    float S = 0.105 * kp[4], cx = kp[3] * wd;
    if (S > 0.01) {
        vec2 d = (q - vec2(cx, GROUND(cx) + 0.022)) / S; d.y = -d.y;
        float b = u / S, flick = 0.95 + 0.05 * sin(1.7 * t) * sin(0.61 * t);
        vec3 rt, up, fw; look(0.62, 0.15, rt, up, fw);
        // Light from the windows on the snow in front.
        if (abs(d.x) < 4.0 && d.y > -3.0 && d.y < 0.6) {
            vec3 o = rt * d.x + up * d.y - fw * 8.0, f = o - fw * (o.y / fw.y);
            float ou = max(-1.0 - f.z, 0.0), os = max(f.x - 0.74, 0.0), pool = 0.0;
            pool += step(0.0001, ou) * exp(-pow2((f.x + 0.32) / (0.26 + 0.28 * ou))) * exp(-ou * 0.62);
            pool += 0.8 * step(0.0001, ou) * exp(-pow2((f.x - 0.34) / (0.22 + 0.3 * ou))) * exp(-ou * 1.0);
            pool += 0.9 * step(0.0001, os) * (exp(-pow2((f.z + 0.42) / (0.24 + 0.26 * os))) + exp(-pow2((f.z - 0.36) / (0.24 + 0.26 * os)))) * exp(-os * 0.75);
            float shade2 = exp(-2.6 * length(max(abs(f.xz) - vec2(0.80, 1.06), 0.0)));
            pool *= s * (0.7 + 0.9 * drift) * flick * smoothstep(4.0, 2.2, abs(d.x)) * smoothstep(-3.0, -1.2, d.y);
            g = g * (1.0 - 0.45 * shade2 * s) + 0.30 * pool; lamp = max(lamp, 0.62 * pool);
        }
        if (abs(d.x) < 1.7 && d.y > -0.5 && d.y < 2.25) {
            vec3 ro = rt * d.x + up * d.y - fw * 4.0; vec2 hit = march(ro, fw, 8.0, b);
            vec3 p = ro + fw * hit.x;
            if (hit.y > 0.0 && p.y > -0.03) {
                vec3 n = nrm(p, max(0.004, 0.6 * b)), mt = parts(p);
                float skyL = 0.5 + 0.5 * n.y, key = max(dot(n, normalize(vec3(-0.35, 0.75, -0.55))), 0.0);
                float G, A = 0.45, K = 0.0, H = 0.0;
                if (mt.z < mt.x && mt.z < mt.y) { G = 0.16 + 0.10 * skyL + (0.20 + 0.20 * glow) * key; A = 0.42; }
                else if (mt.y < mt.x) { G = 0.05 + 0.05 * key; K = 0.45; }
                else {
                    float grainW = vn(vec2((p.x + p.z) * 5.0, p.y * 60.0));
                    G = 0.05 + 0.10 * key + 0.05 * grainW * skyL; K = 0.35 * (1.0 - key); A = 0.30;
                    float front = step(p.z, -0.94) * step(abs(p.x), 0.70), sidef = step(0.69, p.x) * step(abs(p.z), 0.93);
                    vec2 w1 = pane(p.xy - vec2(-0.32, 0.44), vec2(0.17, 0.17), b), w2 = pane(p.zy - vec2(-0.42, 0.40), vec2(0.17, 0.16), b * 1.4), w3 = pane(p.zy - vec2(0.36, 0.40), vec2(0.17, 0.16), b * 1.4), w4 = pane(p.xy - vec2(0.0, 1.03), vec2(0.10, 0.10), b);
                    float glass = max(front * max(w1.x, w4.x), sidef * max(w2.x, w3.x)), frame = max(front * max(w1.y, w4.y), sidef * max(w2.y, w3.y));
                    vec2 dd = p.xy - vec2(0.34, 0.30); float door = front * smoothstep(b, -b, max(abs(dd.x) - 0.15, abs(dd.y) - 0.30)), light = front * smoothstep(b, -b, max(abs(dd.x) - 0.075, abs(dd.y - 0.13) - 0.075));
                    G = mix(G, 0.19 + 0.10 * key, frame); K *= 1.0 - frame; G = mix(G, 0.045, door);
                    float inside = 0.80 + 0.25 * vn(vec2((p.x + p.z) * 7.0, p.y * 9.0));
                    H = max(glass, 0.8 * light) * inside * flick;
                    // A small lamp beside the door lights the wall.
                    H = max(H, 0.55 * front * exp(-9.0 * length(p.xy - vec2(0.08, 0.60))));
                    G = max(G, 0.9 * H); K *= 1.0 - min(H, 1.0);
                }
                g = mix(g, G, hit.y); a = mix(a, A, hit.y); ink = mix(ink, K, hit.y); c2 *= 1.0 - hit.y; hot *= 1.0 - hit.y; lamp = mix(lamp, H, hit.y);
            }
        }
        float hal = exp(-1.5 * length((d - vec2(0.0, 0.35)) * vec2(0.55, 0.9))); lamp = max(lamp, 0.10 * hal * flick);
        // Smoke from the chimney.
        vec2 top = vec2(dot(vec3(0.36, 1.86, 0.35), rt), dot(vec3(0.36, 1.86, 0.35), up)), e = d - top;
        float wx = 0.20 * e.y * e.y + 0.60 * e.y * (vn(vec2(e.y * 1.1 - 0.35 * t, 2.0)) - 0.5), sw = 0.06 + 0.20 * e.y;
        float sm = kp[5] * exp(-pow2((e.x - wx) / sw)) * smoothstep(0.0, 0.12, e.y) * exp(-0.70 * max(e.y, 0.0)) * smoothstep(0.20, 0.75, fbv(vec2(e.x * 2.6 + 3.0, e.y * 1.8 - 0.5 * t)));
        sm = min(0.6, 0.95 * sm); g = mix(g, 0.40 + 0.18 * glow, sm); a = mix(a, 0.45, sm); c2 *= 1.0 - sm; ink *= 1.0 - sm;
    }
    // Near trees at the sides. The middle stays free.
    for (int i = 0; i < 4; i++) {
        float fi = float(i), left = step(1.5, fi), k = mod(fi, 2.0), hh = (k > 0.5 ? 0.40 : 0.62) * kp[2];
        if (hh < 0.02) continue;
        float x = mix(wd - 0.07 - 0.19 * k, 0.05 + 0.17 * k, left), y = 0.955 + 0.02 * k;
        vec2 n = spruce(vec2(q.x - x, q.y - y + hh) / hh, 5.0 + 3.0 * fi, u / hh);
        g = mix(g, 0.035 + 0.17 * n.y * (0.5 + 0.8 * glow), n.x); a = mix(a, 0.40, n.x); c2 *= 1.0 - n.x; hot *= 1.0 - n.x; lamp *= 1.0 - n.x; ink = mix(ink, 0.75 * (1.0 - n.y), n.x);
    }
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

const WHALES = MARCH + `
float PH;            // the beat of the tail
// The body lies along x, the head at -0.5. y is up.
float bend(float x) { return 0.055 * smoothstep(-0.30, 0.55, x) * sin(3.6 * x - PH); }
float map(vec3 p) {
    p.y -= bend(p.x);
    p.z = abs(p.z);
    float s = clamp(p.x + 0.5, 0.0, 1.0), k = sin(3.14159 * pow(max(s, 0.0008), 0.52));
    float r = 0.112 * pow(max(k, 0.0), 0.86) + 0.004;
    float cy = p.y + 0.014 * smoothstep(0.45, 0.10, s);                         // the lower jaw hangs a little
    vec2 e = vec2(cy / (cy > 0.0 ? 0.82 * r : 1.10 * r), p.z / (0.95 * r));
    float d = max((length(e) - 1.0) * r, abs(p.x) - 0.5) * 0.72;
    // Long side fins.
    vec3 q = p - vec3(-0.20, -0.045, 0.075), dir = normalize(vec3(0.50, -0.62 - 0.12 * sin(0.5 * PH), 0.62)), nn = normalize(cross(dir, vec3(1.0, 0.15, 0.0)));
    float h = clamp(dot(q, dir) / 0.29, 0.0, 1.0); vec3 o = q - dir * h * 0.29; o.x += 0.05 * h * h; o += nn * dot(o, nn) * 2.4;
    d = smin(d, (length(o) - 0.034 * pow(max(1.0 - h * h, 0.0), 0.5) * (0.75 + 0.6 * h) - 0.004) * 0.26, 0.012);
    // The small fin on the back.
    vec3 f = p - vec3(0.120, 0.050, 0.0); float fh = clamp(f.y / 0.062, 0.0, 1.0), lead = 0.074 * pow(fh, 1.25), back = 0.066 + 0.022 * fh * fh;      // the front edge leans back to the tip
    d = smin(d, max(max(max(lead - f.x, f.x - back) * 0.72, f.z - 0.0095 * (1.0 - 0.65 * fh)), max(f.y - 0.060, -0.02 - f.y)) * 0.42, 0.012);
    // The tail: two wide blades.
    vec3 v = p - vec3(0.468, 0.0, 0.0); float lift = 0.9 * cos(3.6 * 0.47 - PH) * 0.20; v.y -= lift * v.x * 2.0;
    float zz = clamp(v.z / 0.165, 0.0, 1.0), mid = 0.012 + 0.090 * pow(zz, 1.35), ch = 0.046 * (1.0 - pow(zz, 2.2)) + 0.004;
    float tail = max(max(abs(v.x - mid) - ch, v.z - 0.165), abs(v.y) - 0.0075 * (1.0 - 0.6 * zz));
    return smin(d, tail * 0.6, 0.016);
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / ref.y, wd = ref.x / ref.y;
    vec2 q = rp / ref.y;
    // Light comes down from the surface and gets weak below.
    float ang = (q.x - 0.62 * wd) / (q.y + 0.75), ray = vn(vec2(ang * 9.0 + 0.030 * t, 0.05 * t)) * 0.6 + 0.4 * vn(vec2(ang * 23.0 - 0.04 * t, 4.0 + 0.06 * t));
    float down = exp(-1.7 * q.y), mid = exp(-1.4 * abs(ang));
    float sh = kp[0] * smoothstep(0.38, 0.90, ray) * exp(-1.05 * q.y) * mid;
    // The surface from below: bright windows between the waves.
    float zs = 0.10 / (q.y + 0.045), wv = fbv(vec2((q.x - 0.62 * wd) * zs * 1.6 + 0.06 * t, zs * 2.2 + 0.10 * t));
    float top = smoothstep(0.17, 0.0, q.y) * smoothstep(0.46, 0.66, wv) * (0.35 + 0.65 * mid);
    g = 0.05 + 0.36 * down * (0.40 + 0.60 * mid) + 0.42 * sh + 0.45 * top; a = 0.82; ink = 0.40 * smoothstep(0.45, 1.05, q.y); hot = 0.16 * sh * sh + 0.45 * top * top;

    // A large whale and a young one. They cross the page and come back after a while.
    for (int i = 0; i < 2; i++) {
        float fi = float(i), L = kp[1] * (0.74 - 0.42 * fi);
        if (fi > 0.5 && kp[2] < 0.5) break;
        float way = wd + 1.8 * kp[1], x = way - 0.7 * kp[1] - mod(0.020 * t + 0.45 * way, way);
        vec2 c = vec2(x + 0.30 * kp[1] * fi, 0.47 + 0.20 * kp[1] * fi + 0.030 * sin(0.11 * t + 1.4 * fi));
        vec2 d = rot(0.06 * cos(0.11 * t + 1.4 * fi) - 0.05) * (q - c) / L; d.y = -d.y;
        if (abs(d.x) > 0.70 || abs(d.y) > 0.36) continue;
        PH = (0.55 + 0.30 * fi) * t; float b = u / L;
        vec3 rt, up, fw; look(-0.50 + 0.05 * sin(0.07 * t), 0.30, rt, up, fw);
        vec3 ro = rt * d.x + up * d.y - fw * 1.2; vec2 hit = march(ro, fw, 2.4, b);
        if (hit.y <= 0.0) continue;
        vec3 p = ro + fw * hit.x, n = nrm(p, max(0.002, 0.5 * b)); float py = p.y - bend(p.x), s2 = p.x + 0.5;
        float light = max(n.y, 0.0), wrap = 0.5 + 0.5 * n.y, rim = pow(1.0 - max(-dot(n, fw), 0.0), 3.0);
        // The net of light that waves throw on the back.
        vec2 cp = p.xz * 9.0 + vec2(0.12 * t, 0.0); float net = pow(1.0 - abs(2.0 * vn(cp + 0.7 * vn(cp * 1.9 + 0.2 * t)) - 1.0), 5.0);
        float belly = smoothstep(0.01, -0.045, py) * smoothstep(0.72, 0.45, s2);
        float an = atan(py + 0.02, abs(p.z)), folds = (0.5 + 0.5 * cos(an * 46.0)) * belly * smoothstep(0.52, 0.36, s2);
        float skin = 0.85 + 0.30 * fbv(vec2(p.x * 26.0, an * 5.0));
        float tone = (0.115 + 0.24 * wrap + 0.52 * light * (0.55 + 0.75 * net)) * skin + 0.20 * belly * (0.6 + wrap) - 0.11 * folds + 0.16 * rim * wrap;
        tone += 0.22 * smoothstep(0.072, 0.086, py) * step(0.05, p.x) * step(p.x, 0.30);       // light comes through the fin on the back
        float eye = smoothstep(0.0075, 0.0045, length(vec2(p.x + 0.315, py + 0.018))) * step(0.02, abs(p.z)); tone *= 1.0 - 0.85 * eye;
        // White patches, as on a humpback.
        float dep = exp(-0.8 * c.y) * 1.25, far2 = 0.12 * down;
        g = mix(g, far2 + tone * dep * (0.85 + 0.7 * sh), hit.y); a = mix(a, 0.62 + 0.2 * light, hit.y); ink = mix(ink, 0.25 * (1.0 - wrap) * (1.0 - belly), hit.y); hot = mix(hot, 0.30 * light * net, hit.y);
    }
    // Small particles in the water.
    for (int L = 0; L < 2; L++) {
        float fl = float(L), n = 9.0 + 9.0 * fl; vec2 s = (q + vec2(0.006, 0.010) * t * (1.0 + fl)) * n, id = floor(s);
        float h = h3(id + 31.0 * fl);
        if (h < 0.30 * kp[3]) {
            float l = length(fract(s) - 0.25 - 0.5 * vec2(h3(id + 2.0), h3(id + 6.0)));
            float m = exp(-l * l * 900.0 / (1.0 + fl)) * (0.25 + 0.55 * down + sh) * (0.7 + 0.3 * sin(0.6 * t + 40.0 * h));
            g += 0.32 * m; hot = max(hot, 0.2 * m);
        }
    }
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

const FLAME = `
// A flame on the line y = 0. x and y in flame units, T: time. x: body, y: hot core.
vec2 flameAt(vec2 p, float T) {
    float lift = max(p.y, 0.0);
    vec2 w = vec2(fbv(vec2(p.x * 1.7 + 3.0, p.y * 1.3 - 1.05 * T)), fbv(vec2(p.x * 3.9 + 9.0, p.y * 2.7 - 1.9 * T))) - 0.5;
    float x = p.x + (0.42 * w.x + 0.26 * w.y) * smoothstep(0.0, 0.9, lift);
    // Tongues: tall in the middle, low at the sides, each with its own height.
    float tall = (0.42 + 0.78 * vn(vec2(x * 3.1 + 5.0, 0.55 * T)) + 0.22 * vn(vec2(x * 7.0, 1.1 * T))) * exp(-1.15 * x * x);
    float y = lift / max(tall, 0.02), n = fbv(vec2(x * 4.4, lift * 2.0 - 2.1 * T));
    float f = 1.0 - y + 0.95 * (n - 0.5) * smoothstep(0.0, 0.7, y);
    f *= smoothstep(1.30, 0.85, abs(x)) * smoothstep(-0.10, 0.03, p.y);
    return vec2(smoothstep(0.02, 0.30, f), smoothstep(0.25, 0.95, f - 0.18 * abs(x)));
}
`;

const CAMPFIRE = MARCH + SPRUCE + FLAME + `
// A dome tent. The poles cross over the top, and the cloth is flat between them.
float dome(vec3 p) {
    float k = mix(length(p.xz), 1.12 * max(abs(p.x), abs(p.z)), 0.55);
    return (length(vec2(k / 0.66, p.y / 0.56)) - 1.0) * 0.40;
}
float map(vec3 p) {
    float d = dome(p), pole = abs(abs(p.x) - abs(p.z));
    d -= 0.007 * smoothstep(0.030, 0.0, pole);
    return max(d, -p.y);
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / ref.y, wd = ref.x / ref.y;
    vec2 q = rp / ref.y;
    float H = kp[5], fx = 0.66 * wd, flk = 0.86 + 0.14 * vn(vec2(5.0 * t, 1.0)) + 0.06 * sin(3.1 * t);
    // The sky, with the band of the Milky Way.
    vec2 mw = rot(-0.62) * (q - vec2(0.42 * wd, 0.30)); float band = exp(-pow2(mw.y / 0.21)), dust = fbv(mw * vec2(3.0, 7.0) + 4.0), cloud = fbv(mw * vec2(2.2, 3.4));
    float up = smoothstep(H, 0.1, q.y), milky = kp[2] * band * smoothstep(0.25, 0.65, cloud) * (1.0 - 0.8 * smoothstep(0.48, 0.66, dust) * exp(-pow2(mw.y / 0.06)));
    g = 0.045 + 0.13 * exp(-(H - q.y) * 4.0) + 0.60 * milky + sky(q, u, kp[2] * (0.75 + 0.9 * band)) * (0.35 + 0.65 * up); a = 0.30 + 0.35 * milky; ink = 0.25 * up * (1.0 - milky);
    // Hills, then the wood.
    float ridge = H - 0.05 - 0.21 * kp[3] * fbv(vec2(q.x * 1.6 + 3.0, 1.2)), m = smoothstep(-u, u, q.y - ridge);
    g = mix(g, 0.075 + 0.05 * exp(-(H - q.y) * 9.0), m); a = mix(a, 0.35, m); ink = mix(ink, 0.25, m);
    float near2 = exp(-1.6 * abs(q.x - fx)) * kp[1] * flk;
    for (int i = 0; i < 2; i++) {
        float fi = float(i); vec2 s = spruces(q + vec2(0.31 * fi + 0.8, 0.0), H + 0.006, 17.0 - 7.0 * fi, (0.13 + 0.11 * fi), 2.0 + 5.0 * fi, u);
        float warm = near2 * (0.25 + 0.35 * fi) * smoothstep(H - 0.24, H, q.y);
        g = mix(g, mix(0.055, 0.035, fi) + 0.20 * warm * (0.4 + s.y), s.x); a = mix(a, 0.4, s.x); lamp = mix(lamp, 0.22 * warm * (0.4 + s.y), s.x); ink = mix(ink, (0.45 + 0.3 * fi) * (1.0 - min(1.0, 1.6 * warm)), s.x);
    }
    // Ground with grass, lit by the fire. The eye is a little above it.
    float gd = q.y - H + 0.006 * (fbv(vec2(q.x * 30.0, 2.0)) - 0.5), in1 = smoothstep(-u, u, gd), z = gd + 0.012;
    vec2 gp = vec2((q.x - fx) , (gd - 0.030) * 4.2); float fall = 1.0 / (1.0 + 26.0 * dot(gp, gp));
    float tuft = fbv(vec2(q.x * 60.0, 5.0 / (z + 0.05))) * 0.6 + 0.4 * vn(vec2(q.x * 170.0, q.y * 60.0));
    float lit = kp[1] * flk * fall * (0.45 + 0.9 * tuft);
    g = mix(g, 0.035 + 0.02 * tuft + 0.12 * lit, in1); a = mix(a, 0.35, in1); ink = mix(ink, 0.62 * (1.0 - min(1.0, 2.6 * lit)), in1); hot = mix(hot, 0.0, in1); lamp = mix(lamp, 0.55 * lit, in1);

    // The tent.
    float S = 0.205; vec2 d = (q - vec2(0.40 * wd, H + 0.055)) / S; d.y = -d.y;
    if (abs(d.x) < 2.4 && d.y > -1.4 && d.y < 1.0) {
        vec3 rt, uv, fw; look(-0.52, 0.17, rt, uv, fw); float b = u / S;
        vec3 o = rt * d.x + uv * d.y - fw * 3.0, f = o - fw * (o.y / fw.y);
        float sp = in1 * kp[0] * exp(-2.6 * max(length(f.xz) - 0.62, 0.0)) * step(0.0, length(f.xz) - 0.55); g += 0.16 * sp * (0.5 + tuft); lamp = max(lamp, 0.24 * sp); ink *= 1.0 - 0.7 * sp;
        vec2 hit = abs(d.x) < 0.95 && d.y > -0.35 ? march(o, fw, 6.0, b) : vec2(0.0);
        if (hit.y > 0.0) {
            vec3 p = o + fw * hit.x, n = nrm(p, max(0.003, 0.6 * b)); float pole = abs(abs(p.x) - abs(p.z));
            // A lamp inside: the cloth is bright near it, and thin folds pull to the poles.
            float in2 = exp(-1.9 * length(p - vec3(0.05, 0.16, -0.05))), fold = 0.9 + 0.2 * vn(vec2(pole * 9.0, p.y * 7.0));
            float body = kp[0] * (0.16 + 1.35 * in2 * in2) * fold, seam = smoothstep(0.020 + b, 0.012, pole), hem = smoothstep(0.05, 0.02, p.y);
            float front = step(0.45, -n.z); vec2 dr = vec2(p.x, p.y); float arch = length(vec2(dr.x / 0.27, max(dr.y - 0.08, 0.0) / 0.33)) - 1.0;
            float zip = front * smoothstep(0.045, 0.02, abs(arch)), net = front * smoothstep(0.02, -0.03, arch);
            body = mix(body, body * 1.22 + 0.05, net); body *= 1.0 - 0.55 * max(seam, max(0.8 * zip, 0.6 * hem));
            float outside = 0.16 * kp[1] * flk * max(dot(n, normalize(vec3(0.9, 0.2, -0.45))), 0.0);
            g = mix(g, 0.07 + 0.25 * body + 0.4 * outside, hit.y); a = mix(a, 0.45, hit.y); ink = mix(ink, 0.25 * (1.0 - min(1.0, 2.0 * body)), hit.y); lamp = mix(lamp, clamp(0.95 * body + 0.8 * outside, 0.0, 0.92), hit.y); hot = mix(hot, 0.0, hit.y);
        }
    }
    // The fire: stones, two logs and the flame.
    float F = 0.105; vec2 e = vec2(q.x - fx, H + 0.050 - q.y) / F; float eb = u / F;
    float halo = kp[1] * flk * exp(-2.4 * length((e - vec2(0.0, 0.35)) * F * vec2(1.0, 1.15)) / 0.30);
    g += 0.05 * halo * (1.0 - in1); lamp = max(lamp, 0.26 * halo * halo); ink *= 1.0 - 0.7 * min(1.0, halo);
    // Logs that lean together, then the flame over them.
    for (int i = 0; i < 5; i++) {
        float fi = float(i); vec2 a1 = vec2(-0.62 + 0.31 * fi, -0.03 - 0.07 * sin(1.57 * fi)), b1 = vec2(0.10 - 0.05 * fi, 0.62 - 0.05 * abs(fi - 2.0)), ab = b1 - a1;
        float h = clamp(dot(e - a1, ab) / dot(ab, ab), 0.0, 1.0), rr = 0.066 - 0.022 * h, dl = length(e - a1 - ab * h) - rr, ml = smoothstep(eb, -eb, dl), rim = smoothstep(-0.032, -0.002, dl);
        float ember = smoothstep(0.50, 0.72, vn(vec2(e.x * 13.0 + 7.0 * fi, e.y * 17.0 - 0.10 * t))) * smoothstep(0.1, 0.5, h);
        g = mix(g, 0.05, ml); a = mix(a, 0.3, ml); lamp = mix(lamp, kp[1] * (0.10 + 0.34 * rim * h + 0.45 * ember), ml); hot *= 1.0 - ml; ink = mix(ink, 0.65, ml);
    }
    vec2 fl = flameAt((e - vec2(0.0, 0.10)) * vec2(1.75, 0.66), 0.85 * t) * min(kp[1], 1.0); float fb = min(1.0, fl.x) * (0.80 + 0.20 * smoothstep(0.0, 0.8, e.y));
    g = mix(g, 0.8, fb); a = mix(a, 0.2, fb); ink *= 1.0 - fb; hot *= 1.0 - fb; lamp = mix(lamp, 0.62 + 0.36 * fl.y * fl.y * smoothstep(1.15, 0.15, e.y), fb);
    for (int i = 0; i < 9; i++) {
        float fi = float(i), an = 3.5 + 0.349 * fi * 1.03; vec2 c = vec2(cos(an) * 0.80, sin(an) * 0.24 + 0.02), r = vec2(0.13, 0.095) * (0.8 + 0.4 * h3(vec2(fi, 3.0)));
        vec2 o = (e - c) / r; float l = length(o), ms = smoothstep(eb / r.y, -eb / r.y, l - 1.0), st2 = clamp(dot(o, normalize(-c + vec2(0.0, 0.35))), 0.0, 1.0);
        g = mix(g, 0.06 + 0.42 * st2 * kp[1] * flk, ms); a = mix(a, 0.6, ms); lamp = mix(lamp, 0.35 * st2 * st2 * kp[1], ms); hot *= 1.0 - ms; ink = mix(ink, 0.55 * (1.0 - st2), ms);
    }
    // Smoke and sparks.
    float sy = max(e.y - 0.9, 0.0), wx = 0.10 * sy * sin(0.6 * sy - 0.5 * t) + 0.05 * sy * sy;
    float smoke = kp[4] * exp(-pow2((e.x - wx) / (0.22 + 0.16 * sy))) * smoothstep(0.0, 1.0, sy) * exp(-0.42 * sy) * smoothstep(0.25, 0.8, fbv(vec2(e.x * 1.1, e.y * 0.8 - 0.7 * t)));
    g += 0.22 * smoke; a = max(a, 0.5 * smoke);
    vec2 sq = vec2(e.x + 0.16 * sin(1.3 * e.y - t), e.y - 0.9 * t) * 1.7, id = floor(sq); float hs = h3(id);
    if (hs < 0.16) { vec2 o = fract(sq) - 0.3 - 0.4 * vec2(h3(id + 2.0), h3(id + 6.0)); float m2 = kp[1] * exp(-dot(o, o) * 500.0) * exp(-0.9 * e.x * e.x) * smoothstep(0.7, 1.3, e.y) * smoothstep(4.5, 1.5, e.y); g += 0.7 * m2; lamp = max(lamp, 0.8 * m2); a = max(a, m2); }
    // Two large trees in front frame the picture.
    for (int i = 0; i < 3; i++) {
        float fi = float(i), hh = i == 0 ? 0.98 : i == 1 ? 0.70 : 0.86, x = i == 0 ? 0.03 : i == 1 ? 0.21 : wd - 0.06;
        vec2 n = spruce(vec2(q.x - x, q.y - 1.0 - 0.02 * fi + hh) / hh, 4.0 + 7.0 * fi, u / hh); float warm = near2 * smoothstep(0.35, 0.9, q.y) * 0.5;
        g = mix(g, 0.025 + 0.14 * warm * (0.3 + n.y), n.x); a = mix(a, 0.3, n.x); hot *= 1.0 - n.x; lamp = mix(lamp, 0.10 * warm * (0.4 + n.y), n.x); ink = mix(ink, 0.85 * (1.0 - 0.6 * warm), n.x);
    }
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

const TORII = MARCH + SPRUCE + `
float rope;
// The gate stands in water. Below 0 it is its own mirror picture.
float map(vec3 p) {
    p.y = abs(p.y); p.x = abs(p.x);
    float lean = 0.045 * (1.0 - p.y), d;
    vec3 c = p - vec3(0.40 + lean, 0.0, 0.0);
    d = max(length(c.xz) - 0.052 + 0.010 * p.y, p.y - 0.95);
    d = min(d, max(length(c.xz) - 0.066, abs(p.y - 0.885) - 0.014));                      // the ring below the beam
    vec3 l = vec3(c.x, p.y, abs(p.z)) - vec3(0.0, 0.0, 0.235 - 0.05 * p.y);                  // four small posts
    d = min(d, max(length(l.xz) - 0.030, p.y - 0.46));
    d = min(d, box(l - vec3(0.0, 0.475, 0.0), vec3(0.046, 0.016, 0.046), 0.008));
    d = min(d, box(vec3(c.x, p.y - 0.30, p.z), vec3(0.018, 0.022, 0.265), 0.004));
    d = min(d, box(p - vec3(0.0, 0.70, 0.0), vec3(0.545, 0.034, 0.026), 0.004));            // the lower beam
    d = min(d, box(p - vec3(0.0, 0.815, 0.0), vec3(0.036, 0.085, 0.020), 0.004));
    float bow = 0.105 * pow(p.x / 0.72, 2.4), y = p.y - 0.93 - bow;                         // the bent beams on top
    d = min(d, box(vec3(p.x, y, p.z), vec3(0.625, 0.030, 0.050), 0.004) * 0.85);
    d = min(d, box(vec3(p.x, y - 0.052, p.z), vec3(0.700, 0.024, 0.070), 0.004) * 0.85);
    float rf = abs(p.z) * 0.38;
    return min(d, box(vec3(p.x, y - 0.094 + rf, p.z), vec3(0.735, 0.016, 0.105), 0.004) * 0.80);
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / ref.y, wd = ref.x / ref.y;
    vec2 q = rp / ref.y;
    float W = kp[1], y0 = q.y - W, wet = smoothstep(-u, u, y0), dm = 1.0, rip = 0.0;
    vec2 r = q;
    if (y0 > 0.0) {
        float z = 0.06 / (y0 + 0.012);
        vec2 w = vec2(fbv(vec2(q.x * z * 5.0, z * 9.0 + 0.40 * t)), fbv(vec2(q.x * z * 9.0 + 7.0, z * 21.0 - 0.55 * t))) - 0.5;
        r = vec2(q.x + 0.030 * w.x * kp[5] * smoothstep(0.0, 0.03, y0), W - y0 + (0.09 * w.y + 0.05 * w.x) * kp[5] * smoothstep(0.0, 0.10, y0) * (0.25 + y0));
        r.y = min(r.y, W - 0.0005); dm = 0.78 * exp(-y0 * 1.1); rip = w.y;
    }
    // The sky with the moon, and hills in the mist.
    vec2 md = r - vec2(kp[3] * wd, W - 0.44); float ml = length(md), tone, disc = moonDisc(md, 0.082, u, tone), halo = exp(-ml * 3.2);
    float streak = fbv(vec2(r.x * 1.4 + 0.008 * t, r.y * 9.0)), veil = smoothstep(0.48, 0.78, streak);
    float low = exp(-(W - r.y) * 3.4);
    g = 0.06 + 0.24 * low + 0.34 * halo * (0.8 + 0.5 * veil) + 0.05 * veil + sky(r, u, 0.42) * (1.0 - min(1.0, 1.6 * halo)) * smoothstep(W, 0.2, r.y) * (1.0 - wet); a = 0.45 * low + 0.75 * halo;
    ink = 0.22 * (1.0 - halo) * (1.0 - low); g = mix(g, 0.97 * tone * (1.0 - 0.25 * veil), disc); a = mix(a, 0.35, disc); hot = 0.85 * disc * tone * (1.0 - 0.3 * veil); wh = 0.86;
    for (int i = 0; i < 3; i++) {
        float fi = float(i), top = W - mix(0.21, 0.045, 0.5 * fi) - (0.22 - 0.06 * fi) * (fbv(vec2(r.x * (1.3 + 0.9 * fi) + 5.0 * fi + 2.0, 2.3)) - 0.42);
        float trees = fi > 1.5 ? 0.022 * vn(vec2(r.x * 95.0, 1.0)) * vn(vec2(r.x * 31.0, 4.0)) * 2.0 : 0.004 * vn(vec2(r.x * 120.0, fi));
        float in1 = smoothstep(-u, u, r.y - top + trees), dp = r.y - top;
        g = mix(g, mix(0.21, 0.065, 0.5 * fi) + 0.15 * halo * (1.0 - 0.3 * fi) + 0.12 * kp[2] * smoothstep(0.0, 0.14, dp), in1); a = mix(a, 0.40 + 0.3 * halo, in1); hot *= 1.0 - in1; ink = mix(ink, 0.10 + 0.16 * fi, in1);
    }
    float mist = kp[2] * smoothstep(0.22, 0.80, fbv(vec2(r.x * 1.3 - 0.012 * t, r.y * 7.0))) * exp(-pow2((W - r.y - 0.035) / 0.050));
    g = mix(g, 0.36 + 0.25 * halo, 0.62 * min(1.0, mist)); a = mix(a, 0.6, 0.5 * min(1.0, mist)); ink *= 1.0 - min(1.0, mist);
    // Lamps on the far shore.
    float lx = r.x / 0.105, li = floor(lx), on = step(0.38, h3(vec2(li, 5.0)));
    vec2 lp = vec2((fract(lx) - 0.3 - 0.4 * h3(vec2(li, 2.0))) * 0.105, r.y - W + 0.010 + 0.012 * h3(vec2(li, 8.0)));
    float ld = length(lp * vec2(1.0, mix(1.0, 0.45, wet))), lm = kp[4] * on * (0.8 * exp(-ld * ld * 90000.0) + 0.30 * exp(-ld * 130.0) + 0.06 * exp(-ld * 30.0)) * (0.92 + 0.08 * sin(1.3 * t + li));
    g += 0.6 * lm; lamp = lm; a = max(a, min(1.0, lm));

    // The gate.
    float S = 0.56 * kp[0]; vec2 d = vec2(q.x + (r.x - q.x) * 1.3 - 0.5 * wd, W + 0.030 - q.y) / S;
    if (y0 > 0.030) d.y -= (0.10 * rip * kp[5] * (y0 - 0.02)) / S;
    if (abs(d.x) < 0.95 && d.y < 1.25 && d.y > -1.2) {
        vec3 rt, up, fw; look(0.42, 0.045, rt, up, fw); float b = u / S;
        vec3 ro = rt * d.x + up * d.y - fw * 2.0; vec2 hit = march(ro, fw, 4.0, b);
        if (hit.y > 0.0) {
            vec3 p = ro + fw * hit.x, n = nrm(p, max(0.002, 0.5 * b)); float under = step(p.y, 0.0), h = abs(p.y); if (under > 0.5) n.y = -n.y;
            vec3 L = normalize(vec3(1.4 * (kp[3] - 0.5) + 0.25, 0.45, 0.55));
            float rim = pow(1.0 - max(-dot(n, fw), 0.0), 2.2) * (0.35 + 0.65 * max(dot(n, L) + 0.35, 0.0)), front = max(dot(n, normalize(vec3(-0.5, 0.35, -0.8))), 0.0);
            float wood = 0.85 + 0.3 * vn(vec2((p.x + p.z) * 60.0, p.y * 7.0)), base2 = smoothstep(0.13, 0.10, h + 0.012 * vn(p.xz * 40.0)), cap2 = step(0.985 + 0.105 * pow(abs(p.x) / 0.72, 2.4), h);
            float T = (0.16 + 0.34 * front + 0.55 * rim) * wood; T = mix(T, 0.05 + 0.16 * front + 0.4 * rim, max(base2, cap2));
            float A = mix(0.95, 0.25, max(base2, cap2)), k = hit.y * (1.0 - 0.18 * under * smoothstep(0.0, 0.8, h)), fog = 0.35 * kp[2] * exp(-h * 9.0) * (1.0 - under);
            T = mix(T, 0.30, min(0.6, fog)); T *= mix(1.0, dm, under);
            g = mix(g * dm, T, k); a = mix(a, A, k); hot = mix(hot, 0.25 * rim * rim, k); lamp *= 1.0 - k; ink = mix(ink, (0.42 * (1.0 - front) + 0.35 * max(base2, cap2)) * (1.0 - fog), k); dm = 1.0;
        }
    }
    // Light and dark lines on the water, and the shine below the moon.
    g *= dm; hot *= mix(1.0, 0.8 * dm, wet); lamp *= mix(1.0, 0.75, wet);
    if (y0 > 0.0) {
        float path = exp(-pow2((q.x - kp[3] * wd) / (0.05 + 0.22 * y0))) * smoothstep(0.03, 0.22, rip) * (0.4 + 0.6 * smoothstep(0.0, 0.1, y0));
        g += 0.30 * path * kp[5] + 0.05 * rip; hot = max(hot, 0.40 * path * min(kp[5], 1.0)); a = max(a, 0.6 * path);
        ink = max(ink, 0.22 * smoothstep(0.0, 0.3, y0) * (1.0 - min(1.0, 2.5 * g)));
    }
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

const FIREPLACE = `
// A wall of natural stones. x: tone of the stone, y: distance to the joint, zw: which way its edge looks.
vec4 stones(vec2 p) {
    p += 0.010 * (vec2(fbv(p * 9.0), fbv(p * 9.0 + 5.0)) - 0.5);
    float rh = 0.082, r = floor(p.y / rh), wv = 0.13 + 0.07 * h3(vec2(r, 3.0)), x = p.x / wv + h3(vec2(r, 7.0)), c = floor(x), j0 = 0.32 * (h3(vec2(c, r)) - 0.5), j1 = 0.32 * (h3(vec2(c + 1.0, r)) - 0.5), f = x - c;
    if (f < j0) { c -= 1.0; f += 1.0; j1 = j0; j0 = 0.32 * (h3(vec2(c, r)) - 0.5); } else if (f > 1.0 + j1) { c += 1.0; f -= 1.0; j0 = j1; j1 = 0.32 * (h3(vec2(c + 1.0, r)) - 0.5); }
    vec2 lo = vec2((f - j0) * wv, p.y - r * rh), hi = vec2((1.0 + j1 - f) * wv, rh - lo.y), m = min(lo, hi);
    float d = min(m.x, m.y) - 0.018 * exp(-(m.x + m.y) * 60.0);
    vec2 e = vec2(exp(-hi.x * 110.0) - exp(-lo.x * 110.0), exp(-hi.y * 110.0) - exp(-lo.y * 110.0));
    return vec4(h3(vec2(c, r + 20.0)), d, e);
}
// Natural split firewood log: x = signed distance, y = cross-section up (-1..1), z = along (0..1).
vec3 woodSeg(vec2 p, vec2 a0, vec2 b0, float r0, float r1) {
    vec2 ab = b0 - a0, n = normalize(vec2(-ab.y, ab.x));
    float len = length(ab);
    vec2 dir = ab / max(len, 1e-4);
    float s = dot(p - a0, dir);
    float h = clamp(s / max(len, 1e-4), 0.0, 1.0);
    vec2 d = p - (a0 + dir * clamp(s, 0.0, len));
    float r = mix(r0, r1, h);
    // Slightly squared split-log ends instead of smooth round hotdog caps.
    float ax = abs(s - 0.5 * len) - 0.5 * len;
    float ay = abs(dot(p - a0, n)) - r;
    float boxD = length(max(vec2(ax, ay), 0.0)) + min(max(ax, ay), 0.0);
    float capD = length(d) - r;
    float sd = mix(capD, boxD, 0.58);
    return vec3(sd, dot(p - a0, n) / max(r, 1e-4), h);
}
// Soft yet well-defined wood flame tongue: x = translucent outer flame, y = luminous amber body, z = incandescent foot.
vec3 hearthFlame(vec2 p, float T, float seed) {
    if (p.y < -0.22 || p.y > 1.55 || abs(p.x) > 2.15) return vec3(0.0);
    float lift = max(p.y, 0.0);
    // Rising buoyant curl: steady at the foot, gracefully undulating into slender curling tips.
    float sw1 = vn(vec2(p.x * 1.55 + seed, lift * 1.35 - 0.92 * T)) - 0.5;
    float sw2 = vn(vec2(p.x * 3.40 + seed * 1.9 + 5.1, lift * 2.75 - 1.72 * T)) - 0.5;
    float lean = 0.09 * sin(0.65 * T + seed * 2.1) * lift * lift;
    float x = p.x + lean + (0.34 * sw1 + 0.19 * sw2) * smoothstep(0.0, 0.72, lift);
    // Smooth natural taper from wide base into thin licking tips.
    float width = mix(0.92, 0.22, smoothstep(0.04, 1.08, lift));
    float xn = x / max(width, 0.14);
    // Rising turbulent tongues that split the upper silhouette into delicate thin wisps.
    float lick1 = vn(vec2(x * 3.2 + seed * 1.7, 0.48 * T + seed - lift * 0.65));
    float lick2 = vn(vec2(x * 6.8 + 4.3, 0.92 * T - lift * 1.35));
    float hLim = (0.58 + 0.68 * lick1 + 0.28 * lick2) * exp(-0.72 * x * x);
    float ny = lift / max(hLim, 0.06);
    float flk = vn(vec2(x * 4.8 + seed, lift * 2.6 - 1.95 * T)) * 0.65 + vn(vec2(x * 9.5 + 2.7, lift * 4.8 - 2.9 * T)) * 0.35;
    // Teardrop density field: smooth luminous edge (never hard-cut, never blurry fog).
    float dens = (1.0 - ny) - 0.52 * xn * xn + 0.54 * (flk - 0.47) * smoothstep(0.08, 0.82, ny);
    // Smooth curved foot & zero-at-boundary side fade (eliminates any box cutoff!).
    float foot = smoothstep(-0.08, 0.11, p.y - 0.08 * p.x * p.x);
    float side = smoothstep(1.90, 0.55, abs(p.x)) * exp(-0.35 * x * x);
    float veil = smoothstep(-0.08, 0.24, dens) * foot * side;
    float body = smoothstep(0.10, 0.48, dens) * foot * side;
    float footCore = smoothstep(0.20, 0.80, dens) * exp(-4.3 * lift) * exp(-1.65 * xn * xn) * smoothstep(-0.05, 0.06, p.y) * side;
    return vec3(veil, body, footCore);
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / ref.y, wd = ref.x / ref.y, T = 0.72 * t, ws = sqrt(kp[2]);
    vec2 q = vec2(rp.x / ref.y - kp[0] * wd, 0.885 - rp.y / ref.y);      // 0 is the bed of the fire, y goes up
    float OW = 0.335 * mix(1.0, ws, 0.8), OH = 0.43;
    float flick = 0.90 + 0.075 * vn(vec2(1.8 * T, 2.0)) + 0.032 * sin(3.5 * T) * vn(vec2(0.8 * T, 6.0));
    float room = kp[4] * flick;
    // The opening has a low stone arch.
    float arch = OH - 0.085 * pow2(q.x / OW), inO = smoothstep(u, -u, max(abs(q.x) - OW, q.y - arch)) * step(-0.032, q.y);
    vec2 toF = vec2(0.0, 0.10) - q; float df = length(toF * vec2(1.0, 0.9)); toF /= max(length(toF), 0.001);

    // The stone wall round it. Firelight warms the inner stone edges facing the hearth.
    float ring = max(abs(q.x) - OW, q.y - arch), wallL = room * (exp(-4.0 * max(ring, 0.0)) * 0.62 + 0.15 * exp(-1.55 * df));
    vec4 s4 = stones(q + vec2(0.05, 0.03)); float jt = smoothstep(0.001, 0.010, s4.y), rough = fbv(q * 34.0);
    float vs = smoothstep(0.075, 0.066, q.y - arch) * step(arch, q.y) * step(abs(q.x), OW);
    float an = q.x / OW, key = abs(fract(an * 4.5 + 0.5) - 0.5) * OW / 4.5;
    if (vs > 0.5) { jt = smoothstep(0.001, 0.007, min(key, min(ring, 0.071 - ring) + 0.002)); s4 = vec4(h3(vec2(floor(an * 4.5 + 0.5), 9.0)), 0.0, 0.0, 0.0); }
    float face2 = (0.55 + 0.45 * s4.x) * (0.55 + 0.9 * rough) * mix(0.25, 1.0, jt) + 0.55 * max(dot(s4.zw, toF), 0.0) * jt - 0.25 * max(-dot(s4.zw, toF), 0.0);
    g = 0.032 + 0.028 * jt * (0.5 + s4.x) * rough + 0.78 * wallL * max(face2, 0.0);
    a = 0.28 + 0.72 * min(1.0, 1.9 * wallL);
    ink = 0.44 * (1.0 - min(1.0, 2.2 * wallL)) * (1.38 - 0.38 * jt);
    // Wooden mantel shelf above the arch, warmly under-lit by the fire.
    float my = q.y - OH - 0.105, ml = smoothstep(u, -u, max(abs(my) - 0.030, abs(q.x) - OW - 0.17)), gr = fbv(vec2(q.x * 3.0, q.y * 90.0));
    float under = exp(-pow2(q.x / (1.1 * OW))) * smoothstep(0.030, -0.030, my);
    g = mix(g, 0.042 + 0.048 * gr + room * (0.06 + 0.42 * under * (0.5 + 0.8 * gr) + 0.38 * under * smoothstep(-0.020, -0.028, my)), ml);
    a = mix(a, 0.52 + 0.42 * under, ml);
    ink = mix(ink, 0.40 * (1.0 - under), ml);
    g *= 1.0 - 0.58 * smoothstep(-0.10, -0.030, my) * (1.0 - ml) * smoothstep(-0.028, -0.034, my) * smoothstep(OW + 0.19, OW + 0.12, abs(q.x));

    // Inside the firebox: dark sooty bricks softly lit from the hearth bed below.
    float fire = kp[4] * flick;
    float W = min(0.215 * kp[2], 0.82 * OW), H = 0.335 * kp[1];
    if (inO > 0.0) {
        vec2 bq = q / vec2(0.094, 0.036); bq.x += 0.5 * mod(floor(bq.y), 2.0);
        vec2 bf = fract(bq), bj = min(bf, 1.0 - bf) * vec2(0.094, 0.036);
        float mort = smoothstep(0.0008, 0.0040, min(bj.x, bj.y)), bt = h3(floor(bq));
        float sidew = smoothstep(0.76 * OW, 0.80 * OW, abs(q.x));
        float lit = fire * exp(-pow2(q.x / (0.74 * OW))) * exp(-3.5 * max(q.y - 0.02, 0.0));
        float soot = 0.46 + 0.72 * fbv(q * vec2(7.0, 5.0) + 3.0);
        lit = mix(lit, 0.45 * fire * exp(-4.5 * max(q.y - 0.02, 0.0)) * smoothstep(1.05 * OW, 0.76 * OW, abs(q.x)) + 0.02, sidew);
        float G = 0.012 + 0.70 * lit * mix(0.35, 0.75 + 0.5 * bt, mort) * soot;
        float edge = smoothstep(0.032, 0.0, -ring);
        g = mix(g, G * (1.0 - 0.58 * edge), inO);
        a = mix(a, min(1.0, 0.38 + 1.45 * lit), inO);
        ink = mix(ink, 0.84 * (1.0 - min(1.0, 2.2 * lit)), inO);
        lamp = 0.28 * lit * lit * inO;
    }

    // Hearth stone slab in front catching soft warm firelight.
    float fy = -0.032 - q.y, fl2 = smoothstep(-u, u, fy) * smoothstep(OW + 0.215, OW + 0.21, abs(q.x) - 0.25 * max(fy, 0.0)), lip = smoothstep(u, -u, fy - 0.062);
    float fs = fire * exp(-pow2(q.x / (0.92 * OW))) * exp(-8.5 * max(fy, 0.0)); float slab = fbv(vec2(q.x * 16.0, q.y * 60.0));
    g = mix(g, mix(0.032 + 0.10 * fs, 0.048 + 0.56 * fs * (0.6 + 0.7 * slab), lip), fl2);
    a = mix(a, min(1.0, 0.35 + 1.35 * fs), fl2);
    lamp = max(lamp, 0.22 * fs * fl2 * lip);
    ink = mix(ink, 0.46 * (1.0 - min(1.0, 2.4 * fs)), fl2);
    float dk = smoothstep(-u, u, fy) * (1.0 - fl2); g = mix(g, 0.028 + 0.09 * fs, dk); ink = mix(ink, 0.50, dk);

    // Inside the firebox: slow-breathing ember bed, natural low-stacked split logs,
    // slender layered flames with bright incandescent foot and wispy tips, and drifting sparks.
    wh = 0.82;
    if (inO > 0.01) {
        // 1) Rich mounded bed of slowly breathing glowing embers & dark charcoal ash.
        float bw = abs(q.x) / (1.16 * W);
        float mound = 0.054 * max(1.0 - bw * bw, 0.0) + 0.014 * vn(vec2(q.x * 19.0 + 2.0, 3.1));
        float bed = smoothstep(u * 2.5, -u * 2.5, q.y - mound) * smoothstep(1.04, 0.86, bw) * smoothstep(-0.034, -0.026, q.y) * inO;
        if (bed > 0.001) {
            vec2 cc = q * vec2(40.0, 52.0) + 1.4 * vec2(vn(q * 20.0), vn(q * 20.0 + 4.3));
            float lump = vn(cc) * 0.62 + 0.38 * vn(cc * 2.2 + 3.7);
            // Slow rolling draft breathing across the coals over ~20 seconds.
            float breath = 0.46 + 0.34 * sin(0.16 * T + q.x * 6.0 + 3.8 * vn(vec2(q.x * 4.5, 1.4))) + 0.20 * sin(0.10 * T - q.x * 4.2 + 1.9);
            float coalCore = smoothstep(0.74, 0.14, lump) * smoothstep(1.02, 0.16, bw);
            float emberGlow = (0.22 + 0.78 * coalCore) * breath * (0.84 + 0.16 * flick);
            float bedG = 0.035 + 0.84 * emberGlow;
            g = mix(g, bedG, bed);
            a = mix(a, min(1.0, 0.62 + 0.88 * emberGlow), bed);
            lamp = mix(lamp, clamp(0.78 * emberGlow * (0.35 + 0.65 * coalCore), 0.0, 0.90), bed);
            hot = mix(hot, 0.30 * coalCore * coalCore * coalCore * breath, bed);
            ink = mix(ink, 0.80 * (1.0 - min(1.0, 2.4 * emberGlow)), bed);
        }

        // 2) Distinct rising flame plumes behind the front logs (tall slender central tongue + dancing flanks).
        vec2 fp = vec2(q.x / W, (q.y - 0.036) / H);
        vec3 flCenter = hearthFlame((fp - vec2(0.04, 0.0)) * vec2(1.42, 0.94), T, 2.1);
        vec3 flLeft = hearthFlame((fp - vec2(-0.38, -0.01)) * vec2(1.92, 1.24), T * 1.07 + 4.7, 8.7);
        vec3 flRight = hearthFlame((fp - vec2(0.36, -0.02)) * vec2(1.88, 1.32), T * 0.93 + 9.4, 14.3);
        float bVeil = clamp(flCenter.x + 0.82 * flLeft.x + 0.78 * flRight.x, 0.0, 1.0) * inO;
        float bBody = clamp(flCenter.y + 0.76 * flLeft.y + 0.72 * flRight.y, 0.0, 1.0) * inO;
        float bCore = clamp(flCenter.z + 0.60 * flLeft.z + 0.55 * flRight.z, 0.0, 1.0) * inO;

        // 3) Natural low-stacked split oak firewood: grounded in the coals, clearly legible in front of the fire.
        for (int i = 0; i < 4; i++) {
            if (i == 1) {
                // True thermal flame gradient: incandescent gold-white foot -> rich fiery amber mid -> soft orange tips.
                float tipDim = smoothstep(1.18, 0.06, fp.y);
                float fLum = 0.24 * bVeil * (0.38 + 0.62 * tipDim) + 0.44 * bBody * (0.65 + 0.35 * tipDim) + 0.32 * bCore;
                float fLamp = clamp(0.24 * bVeil * tipDim + 0.44 * bBody * (0.45 + 0.55 * tipDim) + 0.52 * bCore, 0.0, 0.96);
                float fMask = clamp(0.88 * bVeil + 0.45 * bBody, 0.0, 0.96);
                g = mix(g, max(g, fLum), fMask);
                a = mix(a, min(1.0, 0.78 * bVeil + 0.95 * bBody), fMask);
                lamp = max(lamp, fLamp);
                hot = max(hot, clamp(0.84 * bCore * bCore + 0.14 * bCore + 0.06 * bBody * bBody * tipDim, 0.0, 0.90));
                ink *= 1.0 - clamp(0.86 * bVeil + 0.30 * bBody, 0.0, 1.0);
            }
            // Grounded asymmetric hearth stack: thick back log, two staggered low front logs, one casual angled left split.
            vec2 a0 = i == 0 ? vec2(-0.90, 0.072) : i == 1 ? vec2(-0.98, 0.024) : i == 2 ? vec2(-0.08, 0.022) : vec2(-0.76, 0.044);
            vec2 b0 = i == 0 ? vec2(0.84, 0.092)  : i == 1 ? vec2(0.16, 0.044)  : i == 2 ? vec2(0.95, 0.056)  : vec2(-0.20, 0.118);
            float r0 = i == 0 ? 0.036 : i == 1 ? 0.030 : i == 2 ? 0.028 : 0.020;
            float r1 = i == 0 ? 0.030 : i == 1 ? 0.025 : i == 2 ? 0.024 : 0.016;
            vec3 lg = woodSeg(q, a0 * vec2(W, 1.0), b0 * vec2(W, 1.0), r0, r1);
            float bark = vn(vec2(q.x * 36.0 + 7.3 * float(i), q.y * 88.0)) * 0.65 + 0.35 * vn(vec2(q.x * 84.0, q.y * 190.0 + float(i)));
            float m = smoothstep(u, -u, lg.x + 0.0045 * (bark - 0.5)) * inO;
            if (m <= 0.001) continue;
            float along = q.x / W;
            float ny = clamp(lg.y, -1.0, 1.0);
            float nz = sqrt(max(1.0 - ny * ny, 0.0));
            // Slow-glowing alligator-charred ember crevices concentrated along the hot underside and inner fire face.
            vec2 cq = vec2(q.x * 32.0 + 3.1 * float(i), ny * 3.0 + 5.0 * float(i));
            float charNet = smoothstep(0.10, 0.0, abs(vn(cq) - 0.50)) * smoothstep(0.28, 0.72, vn(cq * 2.1 + 2.1));
            float slowPulse = 0.45 + 0.55 * sin(0.16 * T + 5.2 * vn(vec2(q.x * 6.0, float(i) + 1.3)));
            float hotSide = smoothstep(0.22, -0.78, ny) * smoothstep(0.88, 0.08, abs(along));
            float charGlow = charNet * hotSide * slowPulse;
            // Warm glow wrapping smoothly onto the underside (from coals) and grazed top rim facing the flames.
            float coalUnder = smoothstep(-0.08, -0.96, ny) * smoothstep(0.95, 0.12, abs(along)) * 0.68;
            float fireRim = smoothstep(0.45, 0.98, ny) * smoothstep(0.92, 0.14, abs(along)) * 0.40 * fire;
            float logG = 0.024 + 0.072 * bark * nz + 0.34 * coalUnder + 0.34 * fireRim * (0.5 + 0.5 * bark) + 0.58 * charGlow;
            float logLamp = clamp(0.42 * coalUnder + 0.28 * fireRim + 0.72 * charGlow, 0.0, 0.86);
            g = mix(g, logG, m);
            a = mix(a, min(1.0, 0.30 + 0.78 * coalUnder + 0.72 * fireRim + 0.95 * charGlow), m);
            lamp = mix(lamp, logLamp, m);
            hot = mix(hot, 0.18 * charGlow * charGlow, m);
            ink = mix(ink, 0.88 * (1.0 - min(1.0, 2.0 * logG)), m);
        }

        // 4) Slender translucent front flame licks curling out from the narrow crevice between the front logs.
        vec3 flLick1 = hearthFlame((fp - vec2(0.06, 0.015)) * vec2(3.15, 1.85), T * 1.15 + 17.0, 21.4);
        vec3 flLick2 = hearthFlame((fp - vec2(-0.30, 0.020)) * vec2(3.45, 2.15), T * 1.24 + 29.0, 33.1);
        float fVeil = clamp(0.72 * flLick1.x + 0.56 * flLick2.x, 0.0, 1.0) * inO;
        float fBody = clamp(0.68 * flLick1.y + 0.52 * flLick2.y, 0.0, 1.0) * inO;
        float fCore = clamp(0.65 * flLick1.z + 0.50 * flLick2.z, 0.0, 1.0) * inO;
        float fGlow = 0.20 * fVeil + 0.38 * fBody + 0.24 * fCore;
        g = clamp(g + fGlow * (1.0 - 0.55 * g), 0.0, 0.94);
        a = max(a, clamp(0.62 * fVeil + 0.92 * fBody, 0.0, 1.0));
        lamp = max(lamp, clamp(0.24 * fVeil + 0.44 * fBody + 0.42 * fCore, 0.0, 0.92));
        hot = max(hot, clamp(0.62 * fCore * fCore + 0.12 * fCore, 0.0, 0.78));
        ink *= 1.0 - clamp(0.68 * fVeil + 0.40 * fBody, 0.0, 0.95);

        // 5) Delicate golden sparks drifting lazily upward inside the dark brick hearth.
        if (kp[3] > 0.01) {
            for (int L = 0; L < 2; L++) {
                float fl = float(L), n = 10.5 + 5.5 * fl;
                vec2 s = vec2(q.x + 0.032 * sin(8.0 * q.y - 0.75 * T + 2.1 * fl), q.y - (0.14 + 0.055 * fl) * T) * n;
                vec2 id = floor(s);
                float h = h3(id + 17.0 * fl);
                if (h < 0.20 * kp[3]) {
                    vec2 o = fract(s) - 0.25 - 0.5 * vec2(h3(id + 2.0), h3(id + 6.0));
                    float fade = smoothstep(0.05, 0.18, q.y) * smoothstep(OH - 0.01, 0.52 * OH, q.y) * exp(-1.25 * pow2(q.x / W));
                    float tw = 0.45 + 0.55 * sin(2.4 * T + 50.0 * h);
                    float sp = exp(-dot(o, o * vec2(1.0, 0.40)) * 1250.0) * fade * tw * inO;
                    g += 0.85 * sp; a = max(a, sp); lamp = max(lamp, 0.85 * sp); hot = max(hot, 0.55 * sp); ink *= 1.0 - min(1.0, sp);
                }
            }
        }
    }
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

const ZENGARDEN = NOISE_3D + MARCH + `
// Stones on the sand: x, z, the size and the height.
vec4 stoneAt(int i) { return i == 0 ? vec4(1.06, 0.62, 0.37, 1.15) : i == 1 ? vec4(1.62, 0.36, 0.25, 0.72) : i == 2 ? vec4(0.66, 0.34, 0.15, 0.62) : i == 3 ? vec4(-1.42, -0.22, 0.27, 0.80) : vec4(-1.05, -0.42, 0.14, 0.60); }
vec4 S0; float SI;
// A boulder: a ball cut by flat planes, with soft edges.
float map(vec3 p) {
    vec3 q = (p - vec3(S0.x, 0.02, S0.y)) / S0.z; q.y /= S0.w; float d = length(q) - 1.0;
    for (int i = 0; i < 7; i++) {
        float fi = float(i), an = fi * 2.4 + 3.1 * SI, up = 0.85 * h3(vec2(fi, SI + 2.0)) - 0.05; vec3 n = vec3(cos(an) * sqrt(1.0 - up * up), up, sin(an) * sqrt(1.0 - up * up));
        float k = dot(q, n) - 0.66 - 0.26 * h3(vec2(fi + 9.0, SI)); d = -smin(-d, -k, 0.10);
    }
    return d * S0.z * min(1.0, S0.w) * 0.85;
}
void field(vec2 rp, vec2 p0, float px, out float g, out float a) {
    float u = 1.0 / ref.y, wd = ref.x / ref.y, N = 9.5 * kp[0], sc = 0.62 * wd / 1.67;
    // The eye looks down on the garden.
    vec2 uv = vec2(rp.x / ref.y - 0.5 * wd, 0.5 - rp.y / ref.y); float cp = cos(0.80), sp = sin(0.80);
    vec3 ro = vec3(0.0, 2.75, -2.75), rd = normalize(vec3(uv.x, uv.y * cp - 1.42 * sp, uv.y * sp + 1.42 * cp));
    float sG = -ro.y / rd.y; vec3 f = ro + rd * sG; float foot = sG * u / 1.42;
    float la = radians(kp[3]) + 0.06 * sin(0.03 * t); vec3 L = normalize(vec3(sin(la), 0.62, cos(la)));
    // Soft shadows of leaves. They move very slowly.
    vec2 sw = rot(0.6) * f.xz * 1.35 + vec2(0.08 * sin(0.21 * t), 0.06 * cos(0.17 * t));
    float leaf = smoothstep(0.44, 0.60, fbv(sw * 1.6 + 0.7 * vec2(vn(sw * 2.7), vn(sw * 2.7 + 4.0)))) * smoothstep(0.30, 0.62, fbv(sw * 0.55 + 9.0)) * kp[4];

    // The distance to the stones of each group. The rings go round the whole group.
    float dg = 9.0, shade = 0.0, moss = 0.0;
    for (int i = 0; i < 5; i++) {
        if (float(i) >= kp[1]) break;
        vec4 s = stoneAt(i); s.xy *= vec2(sc * 1.6, 1.0); float r = s.z * kp[2]; vec2 d = f.xz - s.xy;
        dg = smin(dg, length(d) - r * 0.92, 0.30);
        // Its shadow on the sand.
        vec3 o = vec3(d.x, -0.3 * r * s.w, d.y); float b = dot(o, L), c = dot(o, o) - b * b; if (b < 0.0) shade = max(shade, smoothstep(1.05 * r, 0.72 * r, sqrt(max(c, 0.0))));
        shade = max(shade, 0.7 * smoothstep(1.35 * r, 0.85 * r, length(d)));
    }
    float wob = 0.05 * sin(f.x * 1.3 + 0.6) + 0.02 * sin(f.x * 3.1), reach = 5.0 / N, e = dg - 0.05;
    float ph = f.z + wob, inR = step(e, reach) * step(0.0, e); vec2 dir = normalize(vec2(-0.065 * cos(f.x * 1.3 + 0.6), 1.0));
    if (inR > 0.5) {
        vec2 h = vec2(0.012, 0.0); float gx = 9.0, gz = 9.0;
        for (int i = 0; i < 5; i++) { if (float(i) >= kp[1]) break; vec4 s = stoneAt(i); s.xy *= vec2(sc * 1.6, 1.0); float r = s.z * kp[2] * 0.92; gx = smin(gx, length(f.xz + h - s.xy) - r, 0.30); gz = smin(gz, length(f.xz + h.yx - s.xy) - r, 0.30); }
        dir = normalize(vec2(gx - dg, gz - dg) + 1e-5); ph = e;
    }
    // Light on the sides of each groove. Far lines get soft, or they would flicker.
    float fr = clamp(0.42 / (N * foot * 2.4), 0.0, 1.0), w = fract(ph * N), prof = abs(2.0 * w - 1.0), slope = sin(6.28318 * w) * 0.8 + 0.35 * sin(12.56636 * w);
    float lipR = exp(-pow2((e - reach) / 0.016)) * step(0.0, e);
    float lit = 0.62 - fr * 0.62 * slope * dot(dir, L.xz) * 1.25 + 0.10 * fr * (prof - 0.5) + 0.10 * lipR;
    float grit = h3(floor(rp / max(1.0, 0.0014 * ref.y))) - 0.5, pat = fbv(f.xz * 2.0 + 3.0) - 0.5;
    float sand = 0.56 * lit + 0.050 * grit * (0.4 + 0.6 * fr) + 0.05 * pat;
    float far2 = smoothstep(-2.0, 3.6, f.z);
    // Moss at the foot of the stones.
    float ms = smoothstep(0.075, 0.0, e + 0.09 * (fbv(f.xz * 7.0) - 0.5)) * step(0.5, kp[1]), mt = fbv(f.xz * 30.0), sun = (1.0 - 0.62 * shade) * (1.0 - 0.50 * leaf);
    g = mix(sand, 0.10 + 0.34 * mt, ms) * sun * (1.06 - 0.45 * far2) + 0.015; a = mix(0.30 + 0.10 * lit, 0.95, ms); ink = 0.35 * shade + 0.16 * leaf + 0.10 * far2; hot = 0.0;
    // The stones.
    float best = 99.0;
    for (int i = 0; i < 5; i++) {
        if (float(i) >= kp[1]) break;
        S0 = stoneAt(i); S0.x *= sc * 1.6; S0.z *= kp[2]; SI = float(i);
        vec3 c = vec3(S0.x, 0.2 * S0.z, S0.y); float b = dot(c - ro, rd), h = length(ro + rd * b - c), R = S0.z * max(1.0, S0.w) * 1.12; if (h > R) continue;
        float s0 = b - sqrt(max(R * R - h * h, 0.0)); vec2 hit = march(ro + rd * s0, rd, 2.0 * R, foot); vec3 p = ro + rd * (s0 + hit.x);
        if (hit.y <= 0.0 || s0 > best || p.y < 0.0) continue;
        vec3 n = nrm(p, 0.012 * S0.z + 0.5 * foot), k = (p - c) / S0.z * 3.0 + 7.0 * SI;
        float tx = fb3(k * 1.3), ty = fb3(k * 1.3 + 11.0), fine = fb3(k * 5.0 + 3.0); n = normalize(n + 0.55 * vec3(tx - 0.5, 0.5 * (fine - 0.5), ty - 0.5));
        float dif = max(dot(n, L), 0.0), amb = 0.5 + 0.5 * n.y, base2 = smoothstep(0.0, 0.30 * S0.z, p.y), mo = smoothstep(0.52, 0.70, tx * 0.6 + 0.4 * fine + 0.30 * n.y - 0.25 * base2);
        float vein = smoothstep(0.035, 0.0, abs(ty - 0.5)) * 0.10, G = (0.07 + 0.14 * amb + 0.70 * dif * (1.0 - 0.45 * leaf)) * (0.60 + 0.75 * fine) * (0.55 + 0.45 * base2) + vein * dif;
        g = mix(g, mix(G, 0.07 + 0.34 * (0.3 * amb + dif) * (0.6 + 0.8 * mt), 0.8 * mo), hit.y); a = mix(a, mix(0.16, 0.95, mo), hit.y); ink = mix(ink, 0.50 * (1.0 - min(1.0, 2.6 * G)), hit.y); best = s0;
    }
    a = clamp(a * mix(1.35, 0.6, peak), 0.0, 1.0);
}
`;

export const SOLID_SHADERS: Record<string, string> = {
    auroracabin: AURORACABIN, whales: WHALES, campfire: CAMPFIRE, torii: TORII,
    fireplace: FIREPLACE, zengarden: ZENGARDEN,
};
