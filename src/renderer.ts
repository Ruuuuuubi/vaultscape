import { Platform } from "obsidian";
import { type AstroState, computeAstro } from "./astro";
import { harmonyColours, hexRgb, type Rgb } from "./colors";
import type VaultscapePlugin from "./main";
import { Media, place } from "./media";
import { hasZoom, SHADERS } from "./shaders/index";
import { fieldMax, VERTEX } from "./shaders/waves";
import { DITHER_MODES, SOFT_SCALE, THUMB_VALUES } from "./styles/catalogue";
import { isOwn, kindOf, type LivePlace, OWN, pathOf } from "./styles/own";
import { rowsOf } from "./styles/params";
import { hasStyle, type VaultscapeSettings, paramOf, type StyleValues, valuesOf } from "./settings";

export type { Rgb };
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
    mouse?: [number, number];
}

interface SideCanvas {
    canvas: HTMLCanvasElement;
    gl: WebGLRenderingContext;
    u: Uniforms;
    ws: HTMLElement;
    org: [number, number];
}

interface BlendCanvas {
    canvas: HTMLCanvasElement;
    gl: WebGLRenderingContext;
    u: Uniforms;
    style: string;
}

/* Chromium only. An iPhone does not have it. */
interface Battery { charging: boolean }

const WAVES_FPS = 12;
const SAVE_MIN = 8;         // power saving halves the pictures per second, but not below this
const KP = 10;              // the length of kp in the shaders
const REACT_INDEX: Record<string, number> = { off: 0, glow: 1, parallax: 2, both: 3 };
const ATMOS_INDEX: Record<string, number> = { off: 0, fireflies: 1, rain: 2, snow: 3, stars: 4, sunbeams: 5, scanlines: 6, bloom: 7 };
const FOCUS_STYLE_INDEX: Record<string, number> = { ring: 0, shift: 1, both: 2 };
const UNIFORMS = ["res", "org", "ref", "t", "dens", "fmax", "bright", "green", "dim", "halfW", "fade", "side", "base", "accent",
    "levels", "detail", "warp", "relief", "lightA", "lineK", "peak", "dith", "dmode", "ribW", "cOn", "harm", "contra", "contra2",
    "kp", "vis", "darkAll", "darkText", "darkEdge", "darkSide", "shadeC", "grain", "mouse", "reactMode", "reactStr",
    "atmos", "atmosStr", "keyPulse", "ripple", "focusInfo",
    "tex", "uv", "tile", "ready", "blurR"];

/* An RGB colour 0..1 from any CSS colour text, or a CSS variable. */
function rgbOf(cssText: string, parent: HTMLElement): Rgb {
    const probe = parent.createDiv();
    probe.style.color = cssText;
    const m = probe.win.getComputedStyle(probe).color.match(/[\d.]+/g);
    probe.remove();
    return m ? [Number(m[0]) / 255, Number(m[1]) / 255, Number(m[2]) / 255] : [0.15, 0.16, 0.18];
}

/* Gives a drawing context back at once. The browser keeps about 16 and then
 * drops the oldest one. */
export function freeGl(gl: WebGLRenderingContext | null): void {
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
}

export function glOf(canvas: HTMLCanvasElement, alpha = false): WebGLRenderingContext | null {
    return canvas.getContext("webgl", { antialias: false, alpha, premultipliedAlpha: true, preserveDrawingBuffer: true });
}
/* A canvas loses its picture with each new size, also if the size is equal. */
function sizeTo(c: HTMLCanvasElement, w: number, h: number): boolean {
    if (c.width === w && c.height === h) return false;
    c.width = w;
    c.height = h;
    return true;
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
    paused = false;          // manual pause toggle via command
    overrideStyle: string | null = null; // temporary per-note/rule override
    overrideOff = false;     // temporary per-note `vaultscape: off`
    root: HTMLElement | null = null;
    thumbGl: { canvas: HTMLCanvasElement; gl: WebGLRenderingContext } | null = null;
    gl: WebGLRenderingContext | null = null;
    canvas: HTMLCanvasElement | null = null;
    blend: BlendCanvas | null = null;
    side: SideCanvas | null = null;
    previewOn = false;       // the settings page is open, and its picture runs the film
    onMedia: (() => void) | null = null;
    private astroCache: { at: number; lat: number; lon: number; state: AstroState } | null = null;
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
    private pointerTarget: [number, number] = [-1, -1];
    private pointerSmooth: [number, number] = [-1, -1];
    private pointerMoving = false;
    private ripplePos: [number, number] = [0.5, 0.5];
    private rippleAge = 1;
    private pulseLevel = 0;
    private pulseTarget = 0;
    private fadeEl: HTMLCanvasElement | null = null;
    private fadeTimer = 0;
    private readonly loop = (now: number) => this.tick(now);

    constructor(private readonly plugin: VaultscapePlugin) {
        const nav = window.navigator as Navigator & { getBattery?: () => Promise<Battery> };
        nav.getBattery?.().then((b) => { this.battery = b; }, () => { /* the device does not tell */ });
    }

    private get s(): VaultscapeSettings { return this.plugin.settings; }
    private get doc(): Document { return this.plugin.app.workspace.rootSplit.doc; }
    private get win(): Window { return this.plugin.app.workspace.rootSplit.win; }

    /* Cached local astronomical sky & lunar phase (recomputed once per minute). */
    astroState(): AstroState {
        const now = Date.now(), lat = this.s.bgAstroLat, lon = this.s.bgAstroLon;
        if (!this.astroCache || now - this.astroCache.at > 60000 || this.astroCache.lat !== lat || this.astroCache.lon !== lon) {
            this.astroCache = { at: now, lat, lon, state: computeAstro(lat, lon) };
        }
        return this.astroCache.state;
    }

    /* Effective style currently displayed in the main workspace (respecting per-note overrides). */
    activeStyle(): string { return this.overrideStyle ?? this.s.bgStyle; }
    activeValues(): Values {
        const st = this.activeStyle();
        return st === this.s.bgStyle ? this.s : { ...this.s, ...valuesOf(this.s, st), bgStyle: st };
    }

    /* Applies or clears a temporary per-note / rule scene override without mutating saved settings. */
    setOverride(style: string | null, off = false): void {
        if (this.overrideStyle === style && this.overrideOff === off) return;
        this.overrideStyle = style;
        this.overrideOff = off;
        if (!this.s.bgEnabled) return;
        if (off) this.stop(); else this.start(true);
    }

    /* Pointer position update from main document for optional cursor glow / parallax. */
    setPointer(clientX: number, clientY: number): void {
        if (this.s.bgReact === "off" || !this.root) return;
        const r = this.root.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const nx = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
        const ny = Math.min(1, Math.max(0, (clientY - r.top) / r.height));
        if (this.pointerSmooth[0] < 0) this.pointerSmooth = [nx, ny];
        this.pointerTarget = [nx, ny];
        this.pointerMoving = true;
        this.changed();
    }

    /* Triggers a silky expanding light ripple from a click in the note pane. */
    triggerRipple(clientX: number, clientY: number): void {
        if (this.s.bgReact === "off" || !this.root || !this.moving()) return;
        const r = this.root.getBoundingClientRect();
        if (!r.width || !r.height) return;
        if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) return;
        this.ripplePos = [
            Math.min(1, Math.max(0, (clientX - r.left) / r.width)),
            Math.min(1, Math.max(0, (clientY - r.top) / r.height)),
        ];
        this.rippleAge = 0.002;
        this.changed();
    }

    /* Gently nudges the ambient writing-flow glow on keystrokes when enabled. */
    triggerPulse(): void {
        if (!this.s.bgPulse || !this.moving()) return;
        this.pulseTarget = Math.min(1, this.pulseTarget + 0.34);
        this.changed();
    }

    /* Power saving: half the pictures per second and fewer canvas pixels. */
    private onBattery(): boolean { return this.battery ? !this.battery.charging : Platform.isMobile; }
    saving(): boolean { return this.s.bgPower === "on" || (this.s.bgPower !== "off" && this.onBattery()); }
    rate(): number {
        const fps = this.activeStyle() === "dither" ? Math.min(WAVES_FPS, this.s.bgFps) : this.s.bgFps;
        return this.saving() ? Math.min(fps, Math.max(SAVE_MIN, this.s.bgFps / 2)) : fps;
    }

    /* The open picture or video of yours. null: the style is a drawn one. */
    media(style = this.activeStyle()): Media | null {
        const path = isOwn(style) ? pathOf(style) : "";
        if (this.film && this.film.path !== path) this.dropMedia();
        if (path) this.film ??= new Media(this.plugin.app, path, () => { this.changed(); this.onMedia?.(); });
        return this.film;
    }
    /* Reads the file again, for example after a change of the file. */
    dropMedia(): void {
        this.film?.close();
        this.film = null;
    }
    private own(i: number, style = this.activeStyle()): number { return paramOf(this.s, style, i); }
    playMedia(run: boolean, now: number): void { this.media()?.play(run, this.own(OWN.speed) / 100 * this.s.bgSpeedAll / 100, now); }
    pauseMedia(): void { this.film?.pause(); }
    /* A still picture needs no work. */
    still(): boolean { return isOwn(this.activeStyle()) && !this.media()?.animated && this.own(OWN.drift) === 0; }
    placeOf(pane: [number, number], one: number, time: number, style = this.activeStyle()): LivePlace | null {
        const m = this.media(style);
        return m?.w ? place(pane, [m.w, m.h], one, (i) => this.own(i, style), time) : null;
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
    isDots(style = this.activeStyle()): boolean { return style === "dither" || this.s.bgDither; }
    private dot(): number {
        const st = this.activeStyle();
        if (this.isDots(st)) return this.activeValues().bgDot;
        const k = isOwn(st) ? (this.own(OWN.blur, st) >= 8 ? 2 : 1) : SOFT_SCALE[st] ?? 1;
        return this.saving() ? Math.max(k, Math.min(1.5 * k, 2.25)) : k;
    }

    /* The zoom and the speed: the style's own value times the shared percent. */
    dens(style = this.activeStyle(), v: StyleValues = this.activeValues()): number { return hasZoom(style) ? v.bgDensity / 100 * this.s.bgZoom / 100 : 1; }
    speed(): number { return this.activeValues().bgSpeed * this.s.bgSpeedAll / 100; }

    /* Captures the current canvas to a lightweight 2D snapshot that fades out smoothly. */
    private beginCrossfade(): void {
        this.clearFade();
        if (!this.s.bgFade || !this.canvas || !this.root || !this.canvas.width || !this.canvas.height) return;
        const snap = this.root.createEl("canvas", { cls: "vaultscape-fade" });
        snap.width = this.canvas.width;
        snap.height = this.canvas.height;
        snap.setCssStyles({
            width: this.canvas.style.width,
            height: this.canvas.style.height,
            clipPath: this.canvas.style.clipPath,
        });
        const ctx = snap.getContext("2d");
        if (!ctx) { snap.remove(); return; }
        try {
            ctx.drawImage(this.canvas, 0, 0);
        } catch {
            snap.remove();
            return;
        }
        this.fadeEl = snap;
    }

    private finishCrossfade(): void {
        const el = this.fadeEl;
        if (!el) return;
        window.requestAnimationFrame(() => {
            if (this.fadeEl !== el) return;
            el.addClass("is-out");
            this.fadeTimer = window.setTimeout(() => this.clearFade(), 460);
        });
    }

    private clearFade(): void {
        window.clearTimeout(this.fadeTimer);
        this.fadeTimer = 0;
        this.fadeEl?.remove();
        this.fadeEl = null;
    }

    start(crossfade = false): void {
        this.hold = false;
        if (crossfade) this.beginCrossfade(); else this.clearFade();
        this.stop(crossfade);
        if (!this.s.bgEnabled || this.overrideOff) { this.clearFade(); return; }
        const root = this.doc.querySelector<HTMLElement>(".workspace-split.mod-root");
        if (!root) { this.clearFade(); return; }
        const canvas = root.createEl("canvas", { cls: "vaultscape-canvas", prepend: true });
        const gl = glOf(canvas);
        const u = gl && this.compile(gl, this.activeStyle());
        if (!gl || !u) {
            console.error("Vaultscape: WebGL is not available, so the background is off.");
            canvas.remove();
            this.clearFade();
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
        this.doc.body.dataset.vaultscapeStyle = this.activeStyle();
        this.readColours();
        this.fmax = fieldMax(this.dens());
        this.observer = new ResizeObserver(() => this.resize());
        this.observer.observe(root);
        this.startBlend();
        this.startSide();
        this.resize();
        if (crossfade) {
            this.draw();
            this.finishCrossfade();
        }
        this.frame = window.requestAnimationFrame(this.loop);
    }

    stop(keepFade = false): void {
        window.clearTimeout(this.timer);
        window.clearTimeout(this.lostTimer);
        this.timer = 0;
        window.cancelAnimationFrame(this.frame);
        this.observer?.disconnect();
        const { gl, canvas } = this;
        this.canvas = this.gl = this.observer = this.root = null;
        freeGl(gl);
        canvas?.remove();
        this.stopBlend();
        this.stopSide();
        if (!keepFade) {
            this.clearFade();
            this.doc.body.removeClass("vaultscape-on");
            delete this.doc.body.dataset.vaultscapeStyle;
        }
        if (!this.previewOn) this.pauseMedia();
    }

    /* Optional Dual-Shader Scene Composer layer composited directly over the base
     * canvas using hardware mix-blend-mode. Zero extra canvas when blend is off. */
    private wantsBlend(): string {
        const b = this.s.bgBlendStyle;
        if (!b || this.s.bgBlendMix <= 0 || b === this.activeStyle() || !hasStyle(b) || isOwn(b)) return "";
        return b;
    }
    private startBlend(): void {
        this.stopBlend();
        const st = this.wantsBlend();
        if (!st || !this.root || !this.canvas) return;
        const canvas = this.doc.createElement("canvas");
        canvas.className = "vaultscape-blend";
        this.canvas.after(canvas);
        const gl = glOf(canvas);
        const u = gl && this.compile(gl, st);
        if (!gl || !u) { canvas.remove(); return; }
        this.blend = { canvas, gl, u, style: st };
    }
    private stopBlend(): void {
        if (this.blend) { freeGl(this.blend.gl); this.blend.canvas.remove(); }
        this.blend = null;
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
        const u = gl && this.compile(gl, this.activeStyle());
        if (!gl || !u) { canvas.remove(); return; }
        this.side = { canvas, gl, u, ws, org: [0, 0] };
        this.observer?.observe(ws);
    }

    private stopSide(): void {
        if (this.side) { freeGl(this.side.gl); this.side.canvas.remove(); }
        this.side = null;
    }

    private compile(gl: WebGLRenderingContext, style = this.activeStyle()): Uniforms | null {
        const job = this.begin(gl, style);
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
        if (!this.s.bgEnabled || this.overrideOff) { this.stop(); return; }
        if (!this.gl) { this.start(); return; }
        this.fmax = fieldMax(this.dens());
        if (this.wantsBlend() !== (this.blend?.style ?? "")) this.startBlend();
        if (this.wantsSide() !== !!this.side) this.startSide();
        this.resize();
    }

    private resize(): void {
        // A new size clears the canvas. During a hold nothing draws, and start() sets the size.
        if (this.hold || !this.canvas || !this.root) return;
        const dpr = this.win.devicePixelRatio || 1;
        const r = this.root.getBoundingClientRect();
        const dot = this.dot();
        this.saved = this.saving();
        // Soft styles are drawn smaller and scaled up smoothly.
        const smooth = !this.isDots() && dot !== 1;
        this.canvas.toggleClass("vaultscape-smooth", smooth);
        const w = Math.max(1, Math.ceil(r.width * dpr / dot));
        const h = Math.max(1, Math.ceil(r.height * dpr / dot));
        const sized = sizeTo(this.canvas, w, h);
        this.canvas.setCssStyles({
            width: `${w * dot / dpr}px`,
            height: `${h * dot / dpr}px`,
            clipPath: `inset(0 ${Math.max(0, w * dot / dpr - r.width)}px ${Math.max(0, h * dot / dpr - r.height)}px 0)`,
        });
        const probe = this.root.createDiv({ cls: "vaultscape-probe" });
        const line = Math.min(probe.offsetWidth || 700, r.width);
        probe.remove();
        this.half = (line / 2 + 40) * this.s.bgTextW / 100 * dpr / dot;
        this.fade = 160 * dpr / dot;
        if (this.blend) {
            const bc = this.blend.canvas;
            bc.toggleClass("vaultscape-smooth", smooth);
            sizeTo(bc, w, h);
            bc.setCssStyles({
                width: this.canvas.style.width,
                height: this.canvas.style.height,
                clipPath: this.canvas.style.clipPath,
                opacity: String(Math.min(1, Math.max(0, this.s.bgBlendMix / 100))),
                mixBlendMode: this.s.bgBlendMode || "screen",
            });
        }
        if (this.side) {
            const c = this.side.canvas, wr = this.side.ws.getBoundingClientRect();
            c.toggleClass("vaultscape-smooth", smooth);
            sizeTo(c, Math.max(1, Math.ceil(wr.width * dpr / dot)), Math.max(1, Math.ceil(wr.height * dpr / dot)));
            c.setCssStyles({ left: `${wr.left}px`, top: `${wr.top}px`, width: `${c.width * dot / dpr}px`, height: `${c.height * dot / dpr}px` });
            this.side.org = [Math.round((r.left - wr.left) * dpr / dot), Math.round((r.top - wr.top) * dpr / dot)];
        }
        this.changed();
        // A new size makes the canvas black, so draw before the screen shows it.
        if (sized) this.draw();
    }

    private moving(): boolean {
        if (this.paused || this.speed() <= 0 || this.idle() || this.still()) return false;
        if (Platform.isMobile && !this.s.bgPhoneMotion) return false;
        return this.s.bgAlways || this.doc.hasFocus();
    }

    private stepPointer(dt: number): boolean {
        if (this.s.bgReact === "off" || !this.pointerMoving || this.pointerTarget[0] < 0) return false;
        const k = 1 - Math.exp(-Math.min(dt, 100) / 140);
        this.pointerSmooth[0] += (this.pointerTarget[0] - this.pointerSmooth[0]) * k;
        this.pointerSmooth[1] += (this.pointerTarget[1] - this.pointerSmooth[1]) * k;
        if (Math.hypot(this.pointerTarget[0] - this.pointerSmooth[0], this.pointerTarget[1] - this.pointerSmooth[1]) < 0.0005) {
            this.pointerSmooth = [...this.pointerTarget];
            this.pointerMoving = false;
        }
        return true;
    }

    private stepEffects(dt: number, run: boolean): boolean {
        if (!run) return false;
        let active = false;
        const clamped = Math.min(dt, 100);
        if (this.rippleAge < 1) {
            this.rippleAge = Math.min(1, this.rippleAge + clamped / 1650);
            active = true;
        }
        if (this.pulseLevel > 0.002 || this.pulseTarget > 0.002) {
            this.pulseTarget *= Math.exp(-clamped / 550);
            const k = 1 - Math.exp(-clamped / 160);
            this.pulseLevel += (this.pulseTarget - this.pulseLevel) * k;
            if (this.pulseLevel < 0.002 && this.pulseTarget < 0.002) this.pulseLevel = this.pulseTarget = 0;
            active = true;
        }
        return active;
    }

    private tick(now: number): void {
        if (!this.gl || !this.root) return;
        // Obsidian can rebuild the main note area (a workspace layout loads).
        if (!this.root.isConnected) { this.start(); return; }
        if (this.saving() !== this.saved) this.resize();   // the charger went in or out
        const gap = 1000 / this.rate(), step = now - this.last;
        if (step < gap - 2 && !this.redraw) { this.next(0); return; }
        this.last = now;
        const run = this.moving();
        const ptr = this.stepPointer(step);
        const fx = this.stepEffects(step, run);
        if (!this.previewOn) this.playMedia(run, now);
        if (run) this.time += Math.min(step, 250) / 1000 * this.speed() / 20;
        this.next(run || ptr || fx ? gap - 14 : 200);   // before draw(): an error there must not end the loop
        if (run || ptr || fx || this.redraw) this.draw();
    }

    private draw(): void {
        if (this.hold || !this.gl || !this.u || !this.canvas) return;
        const v = this.activeValues(), st = this.activeStyle();
        const opts: DrawOptions = st === this.s.bgStyle ? {} : { values: v, style: undefined };
        this.drawOn(this.gl, this.u, this.canvas, [0, 0], 0, opts);
        if (this.blend) {
            const b = this.blend;
            const bv: Values = { ...this.s, ...valuesOf(this.s, b.style), bgStyle: b.style, bgAtmos: "off", bgGrain: 0 };
            b.canvas.setCssStyles({
                opacity: String(Math.min(1, Math.max(0, this.s.bgBlendMix / 100))),
                mixBlendMode: this.s.bgBlendMode || "screen",
            });
            const bd = this.dens(b.style, bv);
            this.drawOn(b.gl, b.u, b.canvas, [0, 0], 0, { values: bv, dens: bd, fmax: fieldMax(bd) });
        }
        if (this.side) {
            const { gl, u, canvas, org } = this.side;
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);
            this.drawOn(gl, u, canvas, org, Math.max(this.s.bgSide / 100, 0.0001), opts);
        }
        this.redraw = false;
    }

    /* side: 0 for the note area, or the strength over the side panels. */
    drawOn(gl: WebGLRenderingContext, u: Uniforms, canvas: HTMLCanvasElement, org: [number, number] = [0, 0], side = 0, o: DrawOptions = {}): void {
        const s = o.values ?? this.activeValues(), style = o.style ?? s.bgStyle;
        const ref = o.ref ?? [this.canvas?.width ?? 1, this.canvas?.height ?? 1];
        const isThumb = !!o.style;
        // Above 100, Visibility makes the picture itself brighter. Small pictures are always at 100.
        const see = isThumb ? 1 : s.bgVis / 100, vis = Math.min(1, see), more = isOwn(style) ? 1 : Math.max(1, see);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(u.res, canvas.width, canvas.height);
        gl.uniform2f(u.org, org[0], org[1]);
        gl.uniform2f(u.ref, ref[0], ref[1]);
        gl.uniform1f(u.vis, vis);
        gl.uniform1f(u.side, side > 0 ? Math.max(side * vis, 0.0001) : 0);   // 0 is the note area
        gl.uniform1f(u.t, o.t ?? this.time);
        const light = this.base !== null && (this.base[0] + this.base[1] + this.base[2]) / 3 > 0.5 ? 1 : 0;
        gl.uniform3f(u.shadeC, light, light, light);
        for (const [n, v] of [["darkAll", s.bgDark], ["darkText", s.bgDarkText], ["darkEdge", s.bgEdge], ["darkSide", s.bgSideDark * vis]] as const) gl.uniform1f(u[n], isThumb ? 0 : v / 100);
        if (!isThumb && isOwn(style)) this.drawOwn(gl, u, ref, o, style);
        gl.uniform1f(u.dens, o.dens ?? this.dens(style, s));
        gl.uniform1f(u.fmax, o.fmax ?? this.fmax);
        gl.uniform1f(u.bright, Math.min(1, s.bgBright / 100 * more));
        gl.uniform1f(u.green, Math.min(1, s.bgGreen / 100 * more));
        gl.uniform1f(u.dim, s.bgDim / 100);
        gl.uniform1f(u.halfW, o.half ?? this.half);
        gl.uniform1f(u.fade, o.fade ?? this.fade);
        gl.uniform1f(u.peak, 1 - Math.min(95, Math.max(5, s.bgPeak)) / 100);
        gl.uniform1f(u.levels, s.topoLevels);
        gl.uniform1f(u.detail, s.topoDetail / 100);
        gl.uniform1f(u.warp, s.topoWarp / 100);
        gl.uniform1f(u.relief, s.topoRelief / 100);
        gl.uniform1f(u.lightA, s.topoLight);
        gl.uniform1f(u.lineK, s.topoLines / 100);
        gl.uniform1f(u.dith, s.bgDither ? 1 : 0);
        gl.uniform1f(u.dmode, Math.max(0, Object.keys(DITHER_MODES).indexOf(s.bgDitherMode)));
        gl.uniform3fv(u.base, this.base ?? [0.15, 0.16, 0.18]);
        let accent: Rgb = s.bgTint ? hexRgb(s.bgTint) : this.accent;
        let astroOver = o.params;
        if (!isThumb && s.bgAstroSync) {
            const astro = this.astroState();
            if (s.bgAstroTint) {
                accent = [
                    accent[0] * 0.52 + astro.skyTint[0] * 0.48,
                    accent[1] * 0.52 + astro.skyTint[1] * 0.48,
                    accent[2] * 0.52 + astro.skyTint[2] * 0.48,
                ];
            }
            if (style === "moon") {
                astroOver = { ...(astroOver ?? {}), 3: Math.round(astro.moonPhase * 100) };
            } else if (style === "midnightsun") {
                astroOver = { ...(astroOver ?? {}), 0: Math.round(astro.sunAzNorm * 100) };
            }
        }
        gl.uniform3fv(u.accent, accent);
        if (u.kp) gl.uniform1fv(u.kp, kpOf(this.s, style, astroOver));
        // Multi-colour harmonies (backwards-compatible with bgContrast boolean).
        const mode = s.bgHarmony && s.bgHarmony !== "off" ? s.bgHarmony : (s.bgContrast ? "complement" : "off");
        const { harm, c1, c2 } = harmonyColours(accent, mode, s.bgTint2);
        gl.uniform3fv(u.contra, c1);
        gl.uniform3fv(u.contra2, c2);
        gl.uniform1f(u.cOn, harm > 0 ? 1 : 0);
        gl.uniform1f(u.harm, harm);
        gl.uniform1f(u.grain, isThumb ? 0 : (s.bgGrain || 0) / 100);
        const mp = isThumb ? [-1, -1] : (o.mouse ?? this.pointerSmooth);
        gl.uniform2f(u.mouse, mp[0], mp[1]);
        gl.uniform1f(u.reactMode, isThumb ? 0 : (REACT_INDEX[s.bgReact] ?? 0));
        gl.uniform1f(u.reactStr, (s.bgReactStrength ?? 45) / 100);
        gl.uniform1f(u.atmos, isThumb ? 0 : (ATMOS_INDEX[s.bgAtmos] ?? 0));
        gl.uniform1f(u.atmosStr, (s.bgAtmosStrength ?? 55) / 100);
        gl.uniform1f(u.keyPulse, isThumb ? 0 : this.pulseLevel);
        gl.uniform3f(u.ripple, this.ripplePos[0], this.ripplePos[1], isThumb ? 1 : this.rippleAge);
        const fSnap = !isThumb && this.plugin.focus ? this.plugin.focus.snapshot() : null;
        const fPhase = fSnap?.phase === "focus" ? 1 : fSnap?.phase === "break" ? 2 : 0;
        const fBreath = 0.5 + 0.5 * Math.sin((o.t ?? this.time) * 1.4);
        gl.uniform4f(u.focusInfo, fSnap?.progress ?? 0, fPhase, FOCUS_STYLE_INDEX[s.bgFocusStyle] ?? 2, fBreath);
        gl.uniform1f(u.ribW, o.ribW ?? Math.max(2, s.bgRibW * (this.win.devicePixelRatio || 1) / this.dot()));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    /* Your own picture: where it lies, and the picture itself. */
    private drawOwn(gl: WebGLRenderingContext, u: Uniforms, ref: [number, number], o: DrawOptions, style = this.activeStyle()): void {
        const m = this.media(style), at = this.placeOf(ref, o.one ?? 1 / this.dot(), o.t ?? this.time, style);
        const blur = this.own(OWN.blur, style) / 100 * 0.10 * Math.min(...ref);
        if (m && at && (gl === this.gl || !this.gl)) {
            const side = Math.max(at.ew, at.eh);
            m.want(blur > 0 ? Math.min(side, side * 8 / blur) : side);
        }
        const ready = !!m && !!at && m.bind(gl);
        gl.uniform1i(u.tex, 0);
        gl.uniform1f(u.ready, ready ? 1 : 0);
        gl.uniform1f(u.tile, this.own(OWN.fit, style) === 3 ? 1 : 0);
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
