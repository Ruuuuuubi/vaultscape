import { Platform } from "obsidian";
import type VaultscapePlugin from "./main";
import { hasZoom, SHADERS } from "./shaders/index";
import { fieldMax, VERTEX } from "./shaders/waves";
import { DITHER_MODES, SOFT_SCALE, THUMB_VALUES } from "./styles/catalogue";
import { Media, place } from "./media";
import { isOwn, kindOf, type LivePlace, OWN, pathOf } from "./styles/own";
import { rowsOf } from "./styles/params";
import { type VaultscapeSettings, paramOf, type StyleValues, valuesOf } from "./settings";

export type Rgb = [number, number, number];
export type Uniforms = Record<string, WebGLUniformLocation | null>;
type Values = VaultscapeSettings & StyleValues;

/* A shader program that the driver still prepares. */
export interface Job {
    prog: WebGLProgram;
    vs: WebGLShader;
    fs: WebGLShader;
}

/* Other values than those of the note area, for the preview and the small
 * pictures in the settings page. */
export interface DrawOptions {
    values?: Values;
    style?: string;
    params?: Record<number, number>;
    ref?: [number, number];
    t?: number;
    dens?: number;
    fmax?: number;
    half?: number;
    fade?: number;
    ribW?: number;
    one?: number;        // canvas pixels for one screen pixel
}

interface SideCanvas {
    canvas: HTMLCanvasElement;
    gl: WebGLRenderingContext;
    u: Uniforms;
    ws: HTMLElement;
    org: [number, number];
}

/* Chromium only. An iPhone does not have it. */
interface Battery { charging: boolean }

const WAVES_FPS = 12;
const SAVE_MIN = 8;         // power saving halves the pictures per second, but not below this
const KP = 10;              // the length of kp in the shaders
const UNIFORMS = ["res", "org", "ref", "t", "dens", "fmax", "bright", "green", "dim", "halfW", "fade", "side", "base", "accent",
    "levels", "detail", "warp", "relief", "lightA", "lineK", "peak", "dith", "dmode", "ribW", "cOn", "contra", "kp", "vis",
    "darkAll", "darkText", "darkEdge", "darkSide", "shadeC", "tex", "uv", "tile", "ready", "blurR"];

/* An RGB colour 0..1 from any CSS colour text, or a CSS variable. */
function rgbOf(cssText: string, parent: HTMLElement): Rgb {
    const probe = parent.createDiv();
    probe.style.color = cssText;
    const m = probe.win.getComputedStyle(probe).color.match(/[\d.]+/g);
    probe.remove();
    return m ? [Number(m[0]) / 255, Number(m[1]) / 255, Number(m[2]) / 255] : [0.15, 0.16, 0.18];
}

function hexRgb(hex: string): Rgb {
    const part = (i: number) => parseInt(hex.slice(i, i + 2), 16) / 255;
    return [part(1), part(3), part(5)];
}

/* Gives a drawing context back at once. The browser keeps about 16 and then
 * drops the oldest one. */
export function freeGl(gl: WebGLRenderingContext | null): void {
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
}

export function glOf(canvas: HTMLCanvasElement, alpha = false): WebGLRenderingContext | null {
    return canvas.getContext("webgl", { antialias: false, alpha, premultipliedAlpha: true, preserveDrawingBuffer: true });
}

/* The numbers for the shader. over: other values, for the small pictures. */
function kpOf(s: VaultscapeSettings, style: string, over?: Record<number, number>): Float32Array {
    const out = new Float32Array(KP);
    rowsOf(style).forEach((r, i) => { out[i] = (over?.[i] ?? paramOf(s, style, i)) * r[6]; });
    return out;
}

/* Draws the background on one canvas at the back of the note area, and on a
 * second, see-through canvas over the side panels. */
export class Background {
    base: Rgb | null = null;
    accent: Rgb = [0.5, 0.4, 0.9];
    time = 0;
    hold = false;            // the settings page prepares another style
    root: HTMLElement | null = null;
    thumbGl: { canvas: HTMLCanvasElement; gl: WebGLRenderingContext } | null = null;
    gl: WebGLRenderingContext | null = null;
    canvas: HTMLCanvasElement | null = null;
    side: SideCanvas | null = null;
    previewOn = false;       // the settings page is open, and its picture runs the film
    onMedia: (() => void) | null = null;
    private film: Media | null = null;
    private u: Uniforms | null = null;
    private observer: ResizeObserver | null = null;
    private frame = 0;
    private timer = 0;
    private lostTimer = 0;
    private last = 0;
    private used = performance.now();
    private battery: Battery | null = null;
    private redraw = false;
    private saved = false;   // the state of the power saving at the last resize
    private fmax = 1;
    private half = 0;
    private fade = 1;
    private readonly loop = (now: number) => this.tick(now);

    constructor(private readonly plugin: VaultscapePlugin) {
        const nav = window.navigator as Navigator & { getBattery?: () => Promise<Battery> };
        nav.getBattery?.().then((b) => { this.battery = b; }, () => { /* the device does not tell */ });
    }

    private get s(): VaultscapeSettings { return this.plugin.settings; }
    private get doc(): Document { return this.plugin.app.workspace.rootSplit.doc; }
    private get win(): Window { return this.plugin.app.workspace.rootSplit.win; }

    /* Power saving: half the pictures per second and fewer canvas pixels. */
    private onBattery(): boolean { return this.battery ? !this.battery.charging : Platform.isMobile; }
    saving(): boolean { return this.s.bgPower === "on" || (this.s.bgPower !== "off" && this.onBattery()); }
    rate(): number {
        const fps = this.s.bgStyle === "dither" ? Math.min(WAVES_FPS, this.s.bgFps) : this.s.bgFps;
        return this.saving() ? Math.min(fps, Math.max(SAVE_MIN, this.s.bgFps / 2)) : fps;
    }

    /* The open picture or video of yours. null: the style is a drawn one. */
    media(): Media | null {
        const st = this.s.bgStyle, path = isOwn(st) ? pathOf(st) : "";
        if (this.film && this.film.path !== path) this.dropMedia();
        if (path) this.film ??= new Media(this.plugin.app, path, () => { this.changed(); this.onMedia?.(); });
        return this.film;
    }
    /* Reads the file again, for example after a change of the file. */
    dropMedia(): void {
        this.film?.close();
        this.film = null;
    }
    private own(i: number): number { return paramOf(this.s, this.s.bgStyle, i); }
    playMedia(run: boolean, now: number): void { this.media()?.play(run, this.own(OWN.speed) / 100 * this.s.bgSpeedAll / 100, now); }
    pauseMedia(): void { this.film?.pause(); }
    /* A still picture needs no work. */
    still(): boolean { return isOwn(this.s.bgStyle) && !this.media()?.animated && this.own(OWN.drift) === 0; }
    placeOf(pane: [number, number], one: number, time: number): LivePlace | null {
        const m = this.media();
        return m?.w ? place(pane, [m.w, m.h], one, (i) => this.own(i), time) : null;
    }
    powerText(): string {
        if (this.s.bgPower === "off" || this.s.bgPower === "on") return "";
        if (!this.battery) return Platform.isMobile ? "Power saving is on: this device does not tell when it charges." : "This device does not report its battery. Choose Always to save power.";
        return this.battery.charging ? "Power saving waits: this device is plugged in." : "Power saving is on: this device runs on battery.";
    }

    /* Stands still after some minutes without use. Any key, click, scroll
     * or movement of the pointer in Obsidian starts it again. */
    idle(): boolean { return this.s.bgIdle > 0 && performance.now() - this.used > this.s.bgIdle * 60000; }
    touch(): void {
        const was = this.idle();
        this.used = performance.now();
        if (was) this.wake();
    }

    /* Between two pictures the loop sleeps. A request for each screen refresh
     * would keep the processor busy for nothing. */
    private next(wait: number): void {
        if (wait > 4) this.timer = window.setTimeout(() => { this.timer = 0; this.frame = window.requestAnimationFrame(this.loop); }, wait);
        else this.frame = window.requestAnimationFrame(this.loop);
    }
    private wake(): void {
        if (!this.timer) return;
        window.clearTimeout(this.timer);
        this.timer = 0;
        this.frame = window.requestAnimationFrame(this.loop);
    }
    /* Something changed: draw it at the next refresh, also when it stands still. */
    changed(): void {
        this.redraw = true;
        this.wake();
    }

    /* Screen pixels per canvas pixel. */
    isDots(): boolean { return this.s.bgStyle === "dither" || this.s.bgDither; }
    private dot(): number {
        if (this.isDots()) return this.s.bgDot;
        const k = isOwn(this.s.bgStyle) ? (this.own(OWN.blur) >= 8 ? 2 : 1) : SOFT_SCALE[this.s.bgStyle] ?? 1;
        return this.saving() ? Math.max(k, Math.min(1.5 * k, 2.25)) : k;
    }

    /* The zoom and the speed: the style's own value times the shared percent. */
    dens(style = this.s.bgStyle, v: StyleValues = this.s): number { return hasZoom(style) ? v.bgDensity / 100 * this.s.bgZoom / 100 : 1; }
    speed(): number { return this.s.bgSpeed * this.s.bgSpeedAll / 100; }

    start(): void {
        this.hold = false;
        this.stop();
        if (!this.s.bgEnabled) return;
        const root = this.doc.querySelector<HTMLElement>(".workspace-split.mod-root");
        if (!root) return;
        const canvas = root.createEl("canvas", { cls: "vaultscape-canvas", prepend: true });
        const gl = glOf(canvas);
        const u = gl && this.compile(gl);
        if (!gl || !u) {
            console.error("Vaultscape: WebGL is not available, so the background is off.");
            canvas.remove();
            return;
        }
        // The graphics driver can restart, for example after sleep.
        canvas.addEventListener("webglcontextlost", () => {
            if (this.canvas !== canvas) return;   // stop() gave it back
            this.stop();
            this.lostTimer = window.setTimeout(() => this.start(), 1000);
        });
        this.root = root;
        this.canvas = canvas;
        this.gl = gl;
        this.u = u;
        this.doc.body.addClass("vaultscape-on");
        this.readColours();
        this.fmax = fieldMax(this.dens());
        this.observer = new ResizeObserver(() => this.resize());
        this.observer.observe(root);
        this.startSide();
        this.resize();
        this.frame = window.requestAnimationFrame(this.loop);
    }

    stop(): void {
        window.clearTimeout(this.timer);
        window.clearTimeout(this.lostTimer);
        this.timer = 0;
        window.cancelAnimationFrame(this.frame);
        this.observer?.disconnect();
        const { gl, canvas } = this;
        this.canvas = this.gl = this.observer = this.root = null;
        freeGl(gl);
        canvas?.remove();
        this.stopSide();
        this.doc.body.removeClass("vaultscape-on");
        if (!this.previewOn) this.pauseMedia();
    }

    /* Side panels: a second, see-through canvas on top of the whole workspace.
     * The note area part stays empty, so the panels get a faint picture and
     * the notes do not change. Not on the phone: there the panels are drawers. */
    private wantsSide(): boolean { return (this.s.bgSide > 0 || this.s.bgSideDark > 0) && !Platform.isMobile; }
    private startSide(): void {
        this.stopSide();
        if (!this.wantsSide()) return;
        const ws = this.doc.querySelector<HTMLElement>(".workspace");
        if (!ws) return;
        // First child of body: Obsidian makes every element after .app-container
        // "no-drag", and this canvas covers the window, so the window could not be dragged.
        const canvas = this.doc.body.createEl("canvas", { cls: "vaultscape-side", prepend: true });
        const gl = glOf(canvas, true);
        const u = gl && this.compile(gl);
        if (!gl || !u) { canvas.remove(); return; }
        this.side = { canvas, gl, u, ws, org: [0, 0] };
        this.observer?.observe(ws);
    }

    private stopSide(): void {
        if (this.side) { freeGl(this.side.gl); this.side.canvas.remove(); }
        this.side = null;
    }

    private compile(gl: WebGLRenderingContext): Uniforms | null {
        const job = this.begin(gl, this.s.bgStyle);
        return job && this.finish(gl, job);
    }
    /* Starts the work and does not wait for it. */
    begin(gl: WebGLRenderingContext, style: string): Job | null {
        const vs = gl.createShader(gl.VERTEX_SHADER), fs = gl.createShader(gl.FRAGMENT_SHADER), prog = gl.createProgram();
        if (!vs || !fs) return null;
        gl.shaderSource(vs, VERTEX);
        gl.shaderSource(fs, SHADERS[kindOf(style)]);
        for (const sh of [vs, fs]) { gl.compileShader(sh); gl.attachShader(prog, sh); }
        gl.linkProgram(prog);
        return { prog, vs, fs };
    }
    /* True when finish() does not have to wait. */
    ready(gl: WebGLRenderingContext, job: Job): boolean {
        const ext = gl.getExtension("KHR_parallel_shader_compile") as { COMPLETION_STATUS_KHR: number } | null;
        return !ext || gl.isContextLost() || !!gl.getProgramParameter(job.prog, ext.COMPLETION_STATUS_KHR);
    }
    finish(gl: WebGLRenderingContext, { prog, vs, fs }: Job): Uniforms | null {
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
            console.error("Vaultscape: shader error.", gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs));
            return null;
        }
        gl.useProgram(prog);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, "a");
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        const u: Uniforms = {};
        for (const n of UNIFORMS) u[n] = gl.getUniformLocation(prog, n);
        return u;
    }

    readColours(): void {
        const body = this.doc.body;
        // Read inside the note area: a theme can set the colour there.
        this.base = rgbOf("var(--background-primary)", this.root ?? body);
        this.accent = rgbOf("var(--color-accent, var(--interactive-accent))", body);
        this.changed();
    }

    /* Settings changed: new numbers, same canvas. */
    update(): void {
        if (!this.s.bgEnabled) { this.stop(); return; }
        if (!this.gl) { this.start(); return; }
        this.fmax = fieldMax(this.dens());
        if (this.wantsSide() !== !!this.side) this.startSide();
        this.resize();
    }

    private resize(): void {
        if (!this.canvas || !this.root) return;
        const dpr = this.win.devicePixelRatio || 1;
        const r = this.root.getBoundingClientRect();
        const dot = this.dot();
        this.saved = this.saving();
        // Soft styles are drawn smaller and scaled up smoothly.
        const smooth = !this.isDots() && dot !== 1;
        this.canvas.toggleClass("vaultscape-smooth", smooth);
        const w = Math.max(1, Math.ceil(r.width * dpr / dot));
        const h = Math.max(1, Math.ceil(r.height * dpr / dot));
        this.canvas.width = w;
        this.canvas.height = h;
        // Each canvas pixel covers exactly `dot` screen pixels. Whole dots make
        // the canvas up to one dot larger than the note area. Cut that part
        // off: it would cover the outline of the panel beside it.
        this.canvas.setCssStyles({
            width: `${w * dot / dpr}px`,
            height: `${h * dot / dpr}px`,
            clipPath: `inset(0 ${Math.max(0, w * dot / dpr - r.width)}px ${Math.max(0, h * dot / dpr - r.height)}px 0)`,
        });
        // Half the readable line width plus 40 px, then 160 px of soft edge.
        const probe = this.root.createDiv({ cls: "vaultscape-probe" });
        const line = Math.min(probe.offsetWidth || 700, r.width);
        probe.remove();
        this.half = (line / 2 + 40) * this.s.bgTextW / 100 * dpr / dot;
        this.fade = 160 * dpr / dot;
        if (this.side) {
            const c = this.side.canvas, wr = this.side.ws.getBoundingClientRect();
            c.toggleClass("vaultscape-smooth", smooth);
            c.width = Math.max(1, Math.ceil(wr.width * dpr / dot));
            c.height = Math.max(1, Math.ceil(wr.height * dpr / dot));
            c.setCssStyles({ left: `${wr.left}px`, top: `${wr.top}px`, width: `${c.width * dot / dpr}px`, height: `${c.height * dot / dpr}px` });
            // Whole canvas pixels, so the dots line up with the note area.
            this.side.org = [Math.round((r.left - wr.left) * dpr / dot), Math.round((r.top - wr.top) * dpr / dot)];
        }
        this.changed();
    }

    private moving(): boolean {
        if (this.speed() <= 0 || this.idle() || this.still()) return false;
        if (Platform.isMobile && !this.s.bgPhoneMotion) return false;
        return this.s.bgAlways || this.doc.hasFocus();
    }

    private tick(now: number): void {
        if (!this.gl || !this.root) return;
        // Obsidian can rebuild the main note area (a workspace layout loads).
        if (!this.root.isConnected) { this.start(); return; }
        if (this.saving() !== this.saved) this.resize();   // the charger went in or out
        // The 2 ms margin stops a 60 Hz screen from a drop to 20 pictures per second.
        const gap = 1000 / this.rate(), step = now - this.last;
        if (step < gap - 2 && !this.redraw) { this.next(0); return; }
        this.last = now;
        const run = this.moving();
        if (!this.previewOn) this.playMedia(run, now);
        if (run) this.time += Math.min(step, 250) / 1000 * this.speed() / 20;
        this.next(run ? gap - 14 : 200);   // before draw(): an error there must not end the loop
        if (run || this.redraw) this.draw();
    }

    private draw(): void {
        if (this.hold || !this.gl || !this.u || !this.canvas) return;
        this.drawOn(this.gl, this.u, this.canvas);
        if (this.side) {
            const { gl, u, canvas, org } = this.side;
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);
            this.drawOn(gl, u, canvas, org, Math.max(this.s.bgSide / 100, 0.0001));
        }
        this.redraw = false;
    }

    /* side: 0 for the note area, or the strength over the side panels. */
    drawOn(gl: WebGLRenderingContext, u: Uniforms, canvas: HTMLCanvasElement, org: [number, number] = [0, 0], side = 0, o: DrawOptions = {}): void {
        const s = o.values ?? this.s, style = o.style ?? this.s.bgStyle;
        const ref = o.ref ?? [this.canvas?.width ?? 1, this.canvas?.height ?? 1];
        const vis = o.style ? 1 : s.bgVis / 100;   // the small pictures are always at full strength
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(u.res, canvas.width, canvas.height);
        gl.uniform2f(u.org, org[0], org[1]);
        gl.uniform2f(u.ref, ref[0], ref[1]);
        gl.uniform1f(u.vis, vis);
        gl.uniform1f(u.side, side > 0 ? Math.max(side * vis, 0.0001) : 0);   // 0 is the note area
        gl.uniform1f(u.t, o.t ?? this.time);
        const light = this.base !== null && (this.base[0] + this.base[1] + this.base[2]) / 3 > 0.5 ? 1 : 0;
        gl.uniform3f(u.shadeC, light, light, light);
        for (const [n, v] of [["darkAll", s.bgDark], ["darkText", s.bgDarkText], ["darkEdge", s.bgEdge], ["darkSide", s.bgSideDark * vis]] as const) gl.uniform1f(u[n], o.style ? 0 : v / 100);
        if (!o.style && isOwn(style)) this.drawOwn(gl, u, ref, o);
        gl.uniform1f(u.dens, o.dens ?? this.dens());
        gl.uniform1f(u.fmax, o.fmax ?? this.fmax);
        gl.uniform1f(u.bright, s.bgBright / 100);
        gl.uniform1f(u.green, s.bgGreen / 100);
        gl.uniform1f(u.dim, s.bgDim / 100);
        gl.uniform1f(u.halfW, o.half ?? this.half);
        gl.uniform1f(u.fade, o.fade ?? this.fade);
        // The part of the light that gets the accent colour, kept in 5..95 %.
        gl.uniform1f(u.peak, 1 - Math.min(95, Math.max(5, s.bgPeak)) / 100);
        // Topographic only. WebGL ignores a call with a null location.
        gl.uniform1f(u.levels, s.topoLevels);
        gl.uniform1f(u.detail, s.topoDetail / 100);
        gl.uniform1f(u.warp, s.topoWarp / 100);
        gl.uniform1f(u.relief, s.topoRelief / 100);
        gl.uniform1f(u.lightA, s.topoLight);
        gl.uniform1f(u.lineK, s.topoLines / 100);
        gl.uniform1f(u.dith, s.bgDither ? 1 : 0);
        gl.uniform1f(u.dmode, Math.max(0, Object.keys(DITHER_MODES).indexOf(s.bgDitherMode)));
        gl.uniform3fv(u.base, this.base ?? [0.15, 0.16, 0.18]);
        const accent = s.bgTint ? hexRgb(s.bgTint) : this.accent;
        gl.uniform3fv(u.accent, accent);
        if (u.kp) gl.uniform1fv(u.kp, kpOf(this.s, style, o.params));
        // The opposite colour: the hue turned 180 degrees, the same lightness
        // and saturation (max + min - c is the exact HSL complement).
        const mx = Math.max(...accent), mn = Math.min(...accent);
        gl.uniform3fv(u.contra, accent.map((c) => mx + mn - c));
        gl.uniform1f(u.cOn, s.bgContrast ? 1 : 0);
        gl.uniform1f(u.ribW, o.ribW ?? Math.max(2, s.bgRibW * (this.win.devicePixelRatio || 1) / this.dot()));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    /* Your own picture: where it lies, and the picture itself. */
    private drawOwn(gl: WebGLRenderingContext, u: Uniforms, ref: [number, number], o: DrawOptions): void {
        const m = this.media(), at = this.placeOf(ref, o.one ?? 1 / this.dot(), o.t ?? this.time);
        const blur = this.own(OWN.blur) / 100 * 0.10 * Math.min(...ref);
        if (m && at && (gl === this.gl || !this.gl)) {
            const side = Math.max(at.ew, at.eh);
            m.want(blur > 0 ? Math.min(side, side * 8 / blur) : side);
        }
        const ready = !!m && !!at && m.bind(gl);
        gl.uniform1i(u.tex, 0);
        gl.uniform1f(u.ready, ready ? 1 : 0);
        gl.uniform1f(u.tile, this.own(OWN.fit) === 3 ? 1 : 0);
        gl.uniformMatrix3fv(u.uv, false, at?.uv ?? [1, 0, 0, 0, 1, 0, 0, 0, 1]);
        gl.uniform2f(u.blurR, at ? blur / at.ew : 0, at ? blur / at.eh : 0);
    }

    /* A small picture of one style for the settings page. One WebGL canvas
     * draws them all. thumbDone() gives its context back. */
    thumbStart(style: string, w: number, h: number): Job | null {
        if (!this.thumbGl) {
            const canvas = createEl("canvas");
            canvas.width = w;
            canvas.height = h;
            const gl = glOf(canvas);
            if (!gl) return null;
            this.thumbGl = { canvas, gl };
        }
        return this.begin(this.thumbGl.gl, style);
    }
    thumb(style: string, w: number, h: number, job: Job): string {
        if (!this.thumbGl) return "";
        const { canvas, gl } = this.thumbGl, u = this.finish(gl, job);
        if (!u) return "";
        const own = valuesOf(this.s, style);
        // At least normal strength, so that you recognise a style you set very faint.
        const values: Values = { ...this.s, ...own, bgDim: 0, bgBright: Math.max(own.bgBright, 60), bgGreen: Math.max(own.bgGreen, 50) };
        const dens = this.dens(style, own);
        this.drawOn(gl, u, canvas, [0, 0], 0, { values, style, params: THUMB_VALUES[style], ref: [w, h], t: 37, dens, fmax: fieldMax(dens), half: 0, fade: 1, ribW: Math.max(2, h * 0.035) });
        return canvas.toDataURL("image/jpeg", 0.88);
    }
    thumbDone(): void {
        freeGl(this.thumbGl?.gl ?? null);
        this.thumbGl = null;
    }
}
