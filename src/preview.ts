import type VaultscapePlugin from "./main";
import { type Background, freeGl, glOf, type Job, type Uniforms } from "./renderer";
import { hasStyle, valuesOf } from "./settings";
import { fieldMax } from "./shaders/waves";
import { isOwn, type LivePlace } from "./styles/own";

/* The live picture at the top of the settings page. It has the shape of the
 * note area and the same settings, so the settings window can cover the notes
 * and you still see what a slider does. */
export class Preview {
    dirty = true;
    onTick: (() => void) | null = null;
    gl: WebGLRenderingContext | null;
    job: Job | null = null;
    u: Uniforms | null = null;
    private readonly bg: Background;
    private then: (() => void) | null = null;
    private time: number;
    private last = 0;
    private frame = 0;
    private fmax = 1;
    private fmaxFor = NaN;
    private blendCanvas: HTMLCanvasElement | null = null;
    private blendGl: WebGLRenderingContext | null = null;
    private blendU: Uniforms | null = null;
    private blendStyle = "";
    private readonly loop = (now: number) => this.tick(now);

    constructor(private readonly plugin: VaultscapePlugin, readonly canvas: HTMLCanvasElement) {
        this.bg = plugin.background;
        this.gl = glOf(canvas);
        this.bg.previewOn = true;
        this.time = this.bg.time;
        if (this.gl) { this.setStyle(); this.frame = window.requestAnimationFrame(this.loop); }
    }

    /* The driver prepares the new style in the background. Until then the
     * picture stays still. then() runs when the style is ready. */
    setStyle(then: (() => void) | null = null): void {
        this.u = null;
        this.then = then;
        this.job = this.gl && this.bg.begin(this.gl, this.plugin.settings.bgStyle);
    }

    stop(): void {
        window.cancelAnimationFrame(this.frame);
        this.bg.previewOn = false;
        this.stopBlend();
        freeGl(this.gl);
        this.gl = null;
    }

    private syncBlend(): void {
        const s = this.plugin.settings;
        const want = s.bgBlendStyle && s.bgBlendMix > 0 && s.bgBlendStyle !== s.bgStyle && hasStyle(s.bgBlendStyle) && !isOwn(s.bgBlendStyle)
            ? s.bgBlendStyle : "";
        if (want === this.blendStyle) return;
        this.stopBlend();
        if (!want) return;
        const c = this.canvas.doc.createElement("canvas");
        c.className = "vaultscape-preview-blend";
        this.canvas.after(c);
        const gl = glOf(c);
        const job = gl && this.bg.begin(gl, want);
        const u = gl && job ? this.bg.finish(gl, job) : null;
        if (!gl || !u) { c.remove(); return; }
        this.blendCanvas = c;
        this.blendGl = gl;
        this.blendU = u;
        this.blendStyle = want;
    }

    private stopBlend(): void {
        freeGl(this.blendGl);
        this.blendCanvas?.remove();
        this.blendCanvas = null;
        this.blendGl = null;
        this.blendU = null;
        this.blendStyle = "";
    }

    private prepared(gl: WebGLRenderingContext): void {
        if (!this.job || !this.bg.ready(gl, this.job)) return;
        this.u = this.bg.finish(gl, this.job);
        this.job = null;
        this.dirty = true;
        this.then?.();
        this.then = null;
    }

    private tick(now: number): void {
        if (!this.gl) return;
        this.frame = window.requestAnimationFrame(this.loop);
        this.prepared(this.gl);
        const step = now - this.last;
        if (step < 1000 / this.bg.rate() - 2 && !this.dirty) return;
        this.last = now;
        this.onTick?.();
        const run = this.bg.speed() > 0 && !this.bg.idle() && !this.bg.still();
        this.bg.playMedia(run, now);
        if (run) this.time += Math.min(step, 250) / 1000 * this.bg.speed() / 20;
        if (run || this.dirty) this.draw(this.gl);
    }

    /* The preview is a small copy of the page, so a screen pixel is smaller too. */
    private one(): number { return this.canvas.width / Math.max(1, (this.bg.root?.getBoundingClientRect().width ?? 1200) * (this.canvas.win.devicePixelRatio || 1)); }
    /* Where your own picture lies in the preview. */
    place(): LivePlace | null { return this.bg.placeOf([this.canvas.width, this.canvas.height], this.one(), this.time, this.plugin.settings.bgStyle); }

    private draw(gl: WebGLRenderingContext): void {
        const c = this.canvas, s = this.plugin.settings, dpr = c.win.devicePixelRatio || 1, wide = c.clientWidth;
        if (!wide || !this.u) return;
        const rootWidth = this.bg.root?.getBoundingClientRect().width || 1200, small = wide / rootWidth;
        const dot = this.bg.isDots(s.bgStyle) ? Math.max(1, Math.round(s.bgDot * small * 1.4)) : 1;
        const w = Math.round(wide * dpr / dot), h = Math.round(c.clientHeight * dpr / dot);
        if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
        const line = Math.min(700, rootWidth), k = small * dpr / dot;
        if (!this.bg.base) this.bg.readColours();
        const dens = this.bg.dens(s.bgStyle, s);
        if (this.fmaxFor !== dens) { this.fmaxFor = dens; this.fmax = fieldMax(dens); }
        this.bg.drawOn(gl, this.u, c, [0, 0], 0, { values: s, ref: [w, h], t: this.time, dens, fmax: this.fmax, one: this.one(), half: (line / 2 + 40) * s.bgTextW / 100 * k, fade: 160 * k, ribW: Math.max(2, s.bgRibW * k), mouse: [-1, -1] });
        this.syncBlend();
        if (this.blendCanvas && this.blendGl && this.blendU && this.blendStyle) {
            const bc = this.blendCanvas;
            if (bc.width !== w || bc.height !== h) { bc.width = w; bc.height = h; }
            bc.setCssStyles({
                opacity: String(Math.min(1, Math.max(0, s.bgBlendMix / 100))),
                mixBlendMode: s.bgBlendMode || "screen",
            });
            const bv = { ...s, ...valuesOf(s, this.blendStyle), bgStyle: this.blendStyle, bgAtmos: "off", bgGrain: 0 };
            const bd = this.bg.dens(this.blendStyle, bv);
            this.bg.drawOn(this.blendGl, this.blendU, bc, [0, 0], 0, { values: bv, ref: [w, h], t: this.time, dens: bd, fmax: fieldMax(bd), half: (line / 2 + 40) * s.bgTextW / 100 * k, fade: 160 * k, ribW: Math.max(2, s.bgRibW * k), mouse: [-1, -1] });
        }
        this.dirty = false;
    }
}
