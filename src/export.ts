/* High-resolution PNG wallpaper & 6-second WebM animated loop exporter.
 * Composites the active scene (including Dual-Shader Blend, Colour Harmonies,
 * Living Atmospheres, Film Grain, and Astronomical Sync) cleanly offscreen
 * with zero text dimming and saves directly into the vault or downloads. */

import { type App, normalizePath, Notice } from "obsidian";
import { styleDisplayName } from "./picker";
import { type Background, freeGl, glOf } from "./renderer";
import { fieldMax } from "./shaders/waves";
import { valuesOf } from "./settings";

const CANVAS_BLEND_OPS: Record<string, GlobalCompositeOperation> = {
    screen: "screen",
    lighten: "lighten",
    "plus-lighter": "lighter",
    "soft-light": "soft-light",
    overlay: "overlay",
    "color-dodge": "color-dodge",
};

function safeFilename(base: string, ext: string): string {
    const clean = base.replace(/[\\/:*?"<>|]+/g, "").trim() || "Vaultscape";
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    return `Vaultscape - ${clean} ${stamp}.${ext}`;
}

async function saveBinary(app: App, folder: string, filename: string, buf: ArrayBuffer, mime: string): Promise<string> {
    const dir = normalizePath(folder.trim() || "Backgrounds");
    try {
        if (!app.vault.getFolderByPath(dir)) await app.vault.createFolder(dir);
        const path = normalizePath(`${dir}/${filename}`);
        await app.vault.createBinary(path, buf);
        return path;
    } catch {
        // Fallback: browser download if vault write is unavailable.
        const url = URL.createObjectURL(new Blob([buf], { type: mime }));
        const a = createEl("a");
        a.href = url;
        a.download = filename;
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 5000);
        return filename;
    }
}

/* Renders one full-resolution composited frame (primary + optional blend layer) onto out2d. */
function renderCompositeFrame(
    bg: Background,
    w: number,
    h: number,
    t: number,
    outCtx: CanvasRenderingContext2D,
    pCanvas: HTMLCanvasElement,
    pGl: WebGLRenderingContext,
    pU: Record<string, WebGLUniformLocation | null>,
    bCanvas: HTMLCanvasElement | null,
    bGl: WebGLRenderingContext | null,
    bU: Record<string, WebGLUniformLocation | null> | null,
): void {
    const s = bg.activeValues();
    const cleanVals = { ...s, bgDim: 0, bgDarkText: 0, bgVis: 100 };
    const st = bg.activeStyle();
    const dens = bg.dens(st, cleanVals);
    bg.drawOn(pGl, pU, pCanvas, [0, 0], 0, {
        values: cleanVals,
        ref: [w, h],
        t,
        dens,
        fmax: fieldMax(dens),
        half: 0,
        fade: 1,
        ribW: Math.max(4, s.bgRibW * (h / 1080)),
        mouse: [-1, -1],
    });
    outCtx.globalAlpha = 1;
    outCtx.globalCompositeOperation = "source-over";
    outCtx.drawImage(pCanvas, 0, 0, w, h);

    if (bCanvas && bGl && bU && s.bgBlendStyle && s.bgBlendMix > 0) {
        const bst = s.bgBlendStyle;
        const bVals = { ...cleanVals, ...valuesOf(s, bst), bgStyle: bst, bgAtmos: "off", bgGrain: 0 };
        const bd = bg.dens(bst, bVals);
        bg.drawOn(bGl, bU, bCanvas, [0, 0], 0, {
            values: bVals,
            ref: [w, h],
            t,
            dens: bd,
            fmax: fieldMax(bd),
            half: 0,
            fade: 1,
            ribW: Math.max(4, s.bgRibW * (h / 1080)),
            mouse: [-1, -1],
        });
        outCtx.globalAlpha = Math.min(1, Math.max(0, s.bgBlendMix / 100));
        outCtx.globalCompositeOperation = CANVAS_BLEND_OPS[s.bgBlendMode] ?? "screen";
        outCtx.drawImage(bCanvas, 0, 0, w, h);
        outCtx.globalAlpha = 1;
        outCtx.globalCompositeOperation = "source-over";
    }
}

export async function exportWallpaperPng(app: App, bg: Background, folder: string, width = 2560, height = 1440): Promise<string | null> {
    const st = bg.activeStyle();
    const s = bg.activeValues();
    const out = createEl("canvas");
    out.width = width;
    out.height = height;
    const ctx = out.getContext("2d");
    const pCanvas = createEl("canvas");
    pCanvas.width = width;
    pCanvas.height = height;
    const pGl = glOf(pCanvas);
    if (!ctx || !pGl) {
        new Notice("Vaultscape: this device cannot make the picture.");
        return null;
    }
    const pJob = bg.begin(pGl, st);
    const pU = pJob && bg.finish(pGl, pJob);
    if (!pU) { freeGl(pGl); return null; }

    let bCanvas: HTMLCanvasElement | null = null;
    let bGl: WebGLRenderingContext | null = null;
    let bU: Record<string, WebGLUniformLocation | null> | null = null;
    if (s.bgBlendStyle && s.bgBlendStyle !== st && s.bgBlendMix > 0) {
        bCanvas = createEl("canvas");
        bCanvas.width = width;
        bCanvas.height = height;
        bGl = glOf(bCanvas);
        const bJob = bGl && bg.begin(bGl, s.bgBlendStyle);
        bU = bGl && bJob ? bg.finish(bGl, bJob) : null;
    }

    try {
        renderCompositeFrame(bg, width, height, bg.time || 37, ctx, pCanvas, pGl, pU, bCanvas, bGl, bU);
        const blob = await new Promise<Blob | null>((r) => out.toBlob(r, "image/png"));
        if (!blob) return null;
        const buf = await blob.arrayBuffer();
        const saved = await saveBinary(app, folder, safeFilename(styleDisplayName(st), "png"), buf, "image/png");
        new Notice(`Vaultscape: saved the picture as ${saved}`);
        return saved;
    } finally {
        freeGl(pGl);
        freeGl(bGl);
    }
}

export async function exportWallpaperLoop(app: App, bg: Background, folder: string, seconds = 6, width = 1920, height = 1080): Promise<string | null> {
    if (typeof MediaRecorder === "undefined") {
        new Notice("Vaultscape: this device cannot record a video.");
        return null;
    }
    const st = bg.activeStyle();
    const s = bg.activeValues();
    const out = createEl("canvas");
    out.width = width;
    out.height = height;
    const ctx = out.getContext("2d");
    const pCanvas = createEl("canvas");
    pCanvas.width = width;
    pCanvas.height = height;
    const pGl = glOf(pCanvas);
    if (!ctx || !pGl || typeof out.captureStream !== "function") {
        freeGl(pGl);
        new Notice("Vaultscape: this device cannot record a video.");
        return null;
    }
    const pJob = bg.begin(pGl, st);
    const pU = pJob && bg.finish(pGl, pJob);
    if (!pU) { freeGl(pGl); return null; }

    let bCanvas: HTMLCanvasElement | null = null;
    let bGl: WebGLRenderingContext | null = null;
    let bU: Record<string, WebGLUniformLocation | null> | null = null;
    if (s.bgBlendStyle && s.bgBlendStyle !== st && s.bgBlendMix > 0) {
        bCanvas = createEl("canvas");
        bCanvas.width = width;
        bCanvas.height = height;
        bGl = glOf(bCanvas);
        const bJob = bGl && bg.begin(bGl, s.bgBlendStyle);
        bU = bGl && bJob ? bg.finish(bGl, bJob) : null;
    }

    const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
        ? "video/webm;codecs=vp9"
        : MediaRecorder.isTypeSupported("video/webm;codecs=vp8")
            ? "video/webm;codecs=vp8"
            : "video/webm";

    new Notice(`Vaultscape: records a video of ${seconds} seconds...`);
    try {
        const stream = out.captureStream(30);
        const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6000000 });
        const chunks: Blob[] = [];
        rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
        const stopped = new Promise<void>((r) => { rec.onstop = () => r(); });
        rec.start();

        const fps = 30;
        const frames = Math.max(15, Math.round(seconds * fps));
        const speedStep = (1 / fps) * Math.max(bg.speed(), 12) / 20;
        let t0 = bg.time || 37;
        for (let i = 0; i < frames; i++) {
            renderCompositeFrame(bg, width, height, t0 + i * speedStep, ctx, pCanvas, pGl, pU, bCanvas, bGl, bU);
            await new Promise((r) => window.setTimeout(r, 1000 / fps));
        }
        rec.stop();
        await stopped;
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(chunks, { type: "video/webm" });
        const buf = await blob.arrayBuffer();
        const saved = await saveBinary(app, folder, safeFilename(styleDisplayName(st), "webm"), buf, "video/webm");
        new Notice(`Vaultscape: saved the video as ${saved}`);
        return saved;
    } finally {
        freeGl(pGl);
        freeGl(bGl);
    }
}
