/* The focus timer: work, then a break. It gives the progress to the shader and
 * to the status bar. */

export type FocusPhase = "off" | "focus" | "break";

export const FOCUS_STYLES: Record<string, string> = {
    ring: "A line at the top",
    shift: "A change of colour",
    both: "Both",
};

export interface FocusSnapshot {
    phase: FocusPhase;
    running: boolean;
    progress: number;   // 0..1 elapsed in current block
    remainSec: number;
    label: string;      // e.g. "Focus 24:18" or ""
}

export class FocusTimer {
    phase: FocusPhase = "off";
    running = false;
    private durationMs = 25 * 60000;
    private elapsedMs = 0;
    private lastTick = 0;

    constructor(
        private readonly getFocusMin: () => number,
        private readonly getBreakMin: () => number,
        private readonly onPhaseEnd: (ended: "focus" | "break", next: "focus" | "break") => void,
    ) {}

    start(phase: "focus" | "break" = "focus"): void {
        this.phase = phase;
        this.durationMs = Math.max(1, phase === "focus" ? this.getFocusMin() : this.getBreakMin()) * 60000;
        this.elapsedMs = 0;
        this.lastTick = performance.now();
        this.running = true;
    }

    toggle(): "started" | "paused" | "resumed" {
        if (this.phase === "off") {
            this.start("focus");
            return "started";
        }
        if (this.running) {
            this.step(performance.now());
            this.running = false;
            return "paused";
        }
        this.lastTick = performance.now();
        this.running = true;
        return "resumed";
    }

    reset(): void {
        this.phase = "off";
        this.running = false;
        this.elapsedMs = 0;
    }

    step(now: number): boolean {
        if (!this.running || this.phase === "off") return false;
        const dt = Math.max(0, Math.min(now - this.lastTick, 5000));
        this.lastTick = now;
        this.elapsedMs += dt;
        if (this.elapsedMs >= this.durationMs) {
            const ended = this.phase;
            const next: "focus" | "break" = ended === "focus" ? "break" : "focus";
            this.start(next);
            this.onPhaseEnd(ended, next);
        }
        return true;
    }

    snapshot(now = performance.now()): FocusSnapshot {
        if (this.running) this.step(now);
        if (this.phase === "off") return { phase: "off", running: false, progress: 0, remainSec: 0, label: "" };
        const progress = Math.min(1, Math.max(0, this.elapsedMs / Math.max(this.durationMs, 1)));
        const remainSec = Math.max(0, Math.ceil((this.durationMs - this.elapsedMs) / 1000));
        const mm = String(Math.floor(remainSec / 60)).padStart(2, "0");
        const ss = String(remainSec % 60).padStart(2, "0");
        const tag = this.phase === "focus" ? "Focus" : "Break";
        return {
            phase: this.phase,
            running: this.running,
            progress,
            remainSec,
            label: `${this.running ? "" : "⏸ "}${tag} ${mm}:${ss}`,
        };
    }
}
