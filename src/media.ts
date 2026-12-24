import { type App, normalizePath, TFile, TFolder } from "obsidian";
import { type LivePlace, OWN } from "./styles/own";

/* Your own pictures and videos, from one folder in the vault. */

const PICTURES: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", avif: "image/avif", bmp: "image/bmp" };
const VIDEOS: Record<string, string> = { mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime", m4v: "video/mp4", ogv: "video/ogg" };
const MOVING = ["gif", "webp", "avif", "png"];   // these can hold more than one picture
export const ACCEPT = [...Object.keys(PICTURES), ...Object.keys(VIDEOS)].map((e) => `.${e}`).join(",");
const MAX_SIDE = 4096;   // the largest size that every graphics card takes

export const isVideo = (path: string): boolean => (path.split(".").pop() ?? "").toLowerCase() in VIDEOS;

/* All pictures and videos in the folder and in its subfolders, by name. */
export function listMedia(app: App, folder: string): TFile[] {
    const top = folder.trim() ? app.vault.getFolderByPath(normalizePath(folder)) : null, out: TFile[] = [];
    const walk = (f: TFolder) => {
        for (const c of f.children) {
            if (c instanceof TFile) { const e = c.extension.toLowerCase(); if (e in PICTURES || e in VIDEOS) out.push(c); } else if (c instanceof TFolder) walk(c);
        }
    };
    if (top) walk(top);
    return out.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
}

/* Puts files from this device in the folder of the vault. A file never
 * replaces another one: it gets a number. Gives the new paths. */
export async function addMedia(app: App, folder: string, files: File[]): Promise<string[]> {
    const dir = normalizePath(folder), out: string[] = [];
    if (!app.vault.getFolderByPath(dir)) await app.vault.createFolder(dir);
    for (const f of files) {
        const dotAt = f.name.lastIndexOf("."), ext = f.name.slice(dotAt + 1);
        const low = ext.toLowerCase();
        if (dotAt < 1 || !(low in PICTURES || low in VIDEOS)) continue;
        const name = f.name.slice(0, dotAt).replace(/[\\/:*?"<>|#^[\]]/g, " ").trim() || "Picture";
        let path = normalizePath(`${dir}/${name}.${ext}`);
        for (let i = 1; app.vault.getAbstractFileByPath(path); i++) path = normalizePath(`${dir}/${name} ${i}.${ext}`);
        await app.vault.createBinary(path, await f.arrayBuffer());
        out.push(path);
    }
    return out;
}

function until(el: HTMLVideoElement, good: string): Promise<void> {
    return new Promise((done, fail) => {
        el.addEventListener(good, () => done(), { once: true });
        el.addEventListener("error", () => fail(new Error(el.error?.message || "This device cannot play the file.")), { once: true });
    });
}

/* Opens a video. It reads the file in parts, so a long video does not fill
 * the memory. If a device does not permit that, it reads the whole file. */
async function openVideo(app: App, file: TFile): Promise<{ el: HTMLVideoElement; close: () => void }> {
    const el = createEl("video", { attr: { playsinline: "", preload: "auto" } });
    el.muted = true;
    el.loop = true;
    el.crossOrigin = "anonymous";
    let url = "";
    const close = () => { el.pause(); el.removeAttribute("src"); el.load(); if (url) URL.revokeObjectURL(url); };
    try {
        const first = until(el, "loadeddata");
        el.src = app.vault.getResourcePath(file);
        await first;
    } catch {
        url = URL.createObjectURL(new Blob([await app.vault.readBinary(file)], { type: VIDEOS[file.extension.toLowerCase()] }));
        const second = until(el, "loadeddata");
        el.src = url;
        try { await second; } catch (e) { close(); throw e; }
    }
    return { el, close };
}

function drawInto(canvas: HTMLCanvasElement, src: CanvasImageSource, w: number, h: number): void {
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const c = canvas.getContext("2d");
    if (!c) return;
    c.imageSmoothingQuality = "high";
    c.clearRect(0, 0, w, h);
    c.drawImage(src, 0, 0, w, h);
}

/* A small picture of a file for the settings page, or "" if it fails. */
export async function mediaThumb(app: App, file: TFile, w: number, h: number, page: string): Promise<string> {
    const canvas = createEl("canvas"), c = canvas.getContext("2d");
    if (!c) return "";
    canvas.width = w;
    canvas.height = h;
    c.fillStyle = page;   // behind a see-through picture
    c.fillRect(0, 0, w, h);
    const cover = (src: CanvasImageSource, iw: number, ih: number) => {
        const k = Math.max(w / iw, h / ih);
        c.imageSmoothingQuality = "high";
        c.drawImage(src, (w - iw * k) / 2, (h - ih * k) / 2, iw * k, ih * k);
        return canvas.toDataURL("image/jpeg", 0.8);
    };
    try {
        if (!isVideo(file.path)) {
            const b = await createImageBitmap(new Blob([await app.vault.readBinary(file)], { type: PICTURES[file.extension.toLowerCase()] }));
            const url = cover(b, b.width, b.height);
            b.close();
            return url;
        }
        const { el, close } = await openVideo(app, file);
        try {
            // Many videos start black.
            const there = until(el, "seeked");
            el.currentTime = Math.min(1, (el.duration || 0) / 2);
            // If a file cannot jump, the first frame must do.
            await Promise.race([there, new Promise((r) => window.setTimeout(r, 2000))]);
            return cover(el, el.videoWidth, el.videoHeight);
        } finally { close(); }
    } catch { return ""; }
}

interface GlState { tex: WebGLTexture; version: number }

/* The open file. The note area, the side panels and the settings page all
 * draw from this one. */
export class Media {
    w = 0;
    h = 0;
    error = "";
    readonly video: boolean;
    animated = false;             // a video, or a picture with more than one frame
    private readonly canvas = createEl("canvas");
    private readonly gls = new WeakMap<WebGLRenderingContext, GlState>();
    private version = 0;
    private blob: Blob | null = null;
    private el: HTMLVideoElement | null = null;
    private closeVideo: (() => void) | null = null;
    private frames: ImageDecoder | null = null;
    private frame = 0;
    private due = 0;
    private busy = false;
    private again = false;
    private closed = false;
    private side = 0;             // the long side of the picture that the shader gets
    private seen = -1;

    /* changed() runs when there is something new to draw. */
    constructor(private readonly app: App, readonly path: string, private readonly changed: () => void) {
        this.video = isVideo(path);
        this.load().catch((e: unknown) => {
            if (this.closed) return;
            this.error = e instanceof Error && e.message ? e.message : "The file does not open.";
            this.changed();
        });
    }

    get ready(): boolean { return this.version > 0; }

    private async load(): Promise<void> {
        const file = this.app.vault.getAbstractFileByPath(this.path);
        if (!(file instanceof TFile)) throw new Error("The file is not in the vault on this device.");
        if (this.video) {
            const { el, close } = await openVideo(this.app, file);
            if (this.closed) { close(); return; }
            this.el = el;
            this.closeVideo = close;
            this.w = el.videoWidth;
            this.h = el.videoHeight;
            if (!this.w) throw new Error("This device cannot show the picture of this video.");
            this.animated = true;
            this.version++;
            this.changed();
            return;
        }
        const ext = file.extension.toLowerCase(), data = await this.app.vault.readBinary(file);
        if (this.closed) return;
        this.blob = new Blob([data], { type: PICTURES[ext] });
        await this.redraw();
        if (MOVING.includes(ext) && "ImageDecoder" in window) await this.openFrames(data, PICTURES[ext]);
    }

    /* An animated picture. A device without this decoder shows the first frame. */
    private async openFrames(data: ArrayBuffer, type: string): Promise<void> {
        if (!await ImageDecoder.isTypeSupported(type)) return;
        const d = new ImageDecoder({ data, type });
        await Promise.all([d.tracks.ready, d.completed]);
        if (this.closed || !d.tracks.selectedTrack?.animated) { d.close(); return; }
        this.frames = d;
        this.animated = true;
        this.changed();
    }

    /* The size that the screen needs. A smaller picture costs less memory,
     * and a strong blur needs only a small one. */
    want(side: number): void {
        const steps = [64, 128, 256, 512, 1024, 1536, 2048, 3072, MAX_SIDE];
        const next = steps.find((v) => v >= side) ?? MAX_SIDE;
        if (next === this.side) return;
        this.side = next;
        this.seen = -1;
        if (this.blob && !this.frames) void this.redraw().catch(() => { /* the old picture stays */ });
    }
    private size(iw: number, ih: number): [number, number] {
        const k = Math.min(1, (this.side || 2048) / Math.max(iw, ih));
        return [Math.max(1, Math.round(iw * k)), Math.max(1, Math.round(ih * k))];
    }
    private async redraw(): Promise<void> {
        if (!this.blob) return;
        if (this.busy) { this.again = true; return; }
        this.busy = true;
        try {
            do {
                this.again = false;
                const b = await createImageBitmap(this.blob);
                if (!this.closed) {
                    this.w = b.width;
                    this.h = b.height;
                    drawInto(this.canvas, b, ...this.size(b.width, b.height));
                    this.version++;
                }
                b.close();
            } while (this.again && !this.closed);
        } finally { this.busy = false; }
        if (!this.closed) this.changed();
    }

    /* Runs or stops the film. rate 1 is its own speed. */
    play(run: boolean, rate: number, now: number): void {
        const el = this.el;
        if (el) {
            const speed = Math.min(8, Math.max(0.07, rate));
            if (el.playbackRate !== speed) el.playbackRate = speed;
            if (run && el.paused) el.play().catch(() => { /* the next picture tries again */ }); else if (!run && !el.paused) el.pause();
            return;
        }
        const d = this.frames;
        if (!d || !run || this.busy || now < this.due) return;
        this.busy = true;
        this.frame = (this.frame + 1) % Math.max(1, d.tracks.selectedTrack?.frameCount ?? 1);
        d.decode({ frameIndex: this.frame }).then(({ image }) => {
            if (!this.closed) {
                // Many old GIF files ask for 0. Browsers show those at 10 per second.
                const ms = (image.duration ?? 0) / 1000;
                this.due = now + (ms < 15 ? 100 : ms) / Math.max(0.07, rate);
                drawInto(this.canvas, image, ...this.size(image.displayWidth, image.displayHeight));
                this.version++;
            }
            image.close();
        }).catch(() => { this.due = now + 1000; }).finally(() => { this.busy = false; });
    }
    pause(): void { this.el?.pause(); }

    /* Gives the picture to the graphics card, only when it is a new one. */
    bind(gl: WebGLRenderingContext): boolean {
        if (!this.ready) return false;
        const el = this.el;
        if (el && el.readyState >= 2 && el.currentTime !== this.seen) {
            this.seen = el.currentTime;
            this.version++;
        }
        let g = this.gls.get(gl);
        if (!g) {
            g = { tex: gl.createTexture(), version: 0 };
            this.gls.set(gl, g);
            gl.bindTexture(gl.TEXTURE_2D, g.tex);
            for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
            for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
        } else gl.bindTexture(gl.TEXTURE_2D, g.tex);
        if (g.version === this.version) return true;
        let src: TexImageSource = this.canvas;
        if (el) {
            const [w, h] = this.size(this.w, this.h);
            if (w === this.w) src = el; else drawInto(this.canvas, el, w, h);
        }
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
        g.version = this.version;
        return true;
    }

    close(): void {
        this.closed = true;
        this.closeVideo?.();
        this.frames?.close();
        this.el = this.frames = this.blob = null;
        this.canvas.width = this.canvas.height = 1;
    }
}

/* Where the picture lies in the pane. pane: its size in canvas pixels. one:
 * canvas pixels for one screen pixel. k: the slider values, see OWN.
 * time moves the picture a little if Slow drift is on. */
export function place(pane: [number, number], pic: [number, number], one: number, k: (i: number) => number, time: number): LivePlace {
    const [W, H] = pane, [iw, ih] = pic, fit = k(OWN.fit), an = k(OWN.turn) * Math.PI / 180;
    const c = Math.cos(an), s = Math.sin(an), ac = Math.abs(c), as = Math.abs(s);
    // The pane, measured along the sides of the turned picture.
    const pw = W * ac + H * as, ph = W * as + H * ac;
    let kx = one, ky = one;                                                     // Tile, Real size
    if (fit === 0) kx = ky = Math.max(pw / iw, ph / ih);                       // Fill
    if (fit === 1) kx = ky = Math.min(W / (iw * ac + ih * as), H / (iw * as + ih * ac));   // Fit
    if (fit === 2) { kx = pw / iw; ky = ph / ih; }                             // Stretch
    const d = k(OWN.drift) / 100, zoom = k(OWN.zoom) / 100 * (1 + 0.35 * d * (0.5 - 0.5 * Math.cos(time * 0.11)));
    const ew = iw * kx * zoom, eh = ih * ky * zoom;
    const half = (v: number) => Math.min(0.5, Math.max(-0.5, v));
    const vx = k(OWN.x) / 100 - 0.5 + 0.4 * d * Math.sin(time * 0.07), vy = k(OWN.y) / 100 - 0.5 + 0.4 * d * Math.sin(time * 0.05 + 1);
    // As in CSS: 0 puts the left sides together, 100 the right sides.
    const ox = (pw - ew) * half(c * vx + s * vy), oy = (ph - eh) * half(-s * vx + c * vy);
    const f = k(OWN.mirror) ? -1 : 1;
    // uv = turn back, move, scale. WebGL wants the numbers column by column.
    const a = f * c / ew, b = f * s / ew, e = -s / eh, g = c / eh;
    const tx = 0.5 + f * (-(c * W + s * H) / 2 - ox) / ew, ty = 0.5 + (-(-s * W + c * H) / 2 - oy) / eh;
    return { uv: [a, e, 0, b, g, 0, tx, ty, 1], ew, eh, slackX: W - (ew * ac + eh * as), slackY: H - (ew * as + eh * ac) };
}
