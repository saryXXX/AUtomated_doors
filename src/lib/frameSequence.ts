/**
 * Scroll-driven film: a pre-rendered image sequence painted to a canvas.
 * Compressed frames stay in memory as blobs; only a window around the playhead is
 * decoded, so memory stays flat. Loading is coarse to fine: every 16th frame first,
 * then the gaps, so the shot is scrubbable almost at once and sharpens as it fills.
 */
export interface SequenceOptions {
  canvas: HTMLCanvasElement;
  /** e.g. (i) => `/media/film/d/${pad(i)}.webp` */
  src: (index: number) => string;
  count: number;
  /** Decoded frames kept on each side of the playhead. */
  window?: number;
  onFirstDraw?: () => void;
}

const PARALLEL = 6;

export class FrameSequence {
  private blobs: (Blob | undefined)[];
  private bitmaps = new Map<number, ImageBitmap>();
  private decoding = new Set<number>();
  private ctx: CanvasRenderingContext2D;
  private abort = new AbortController();
  private target = 0;
  private drawn = -1;
  private dead = false;
  private started = false;
  private readonly win: number;

  constructor(private o: SequenceOptions) {
    this.blobs = new Array(o.count);
    this.win = o.window ?? 10;
    this.ctx = o.canvas.getContext("2d", { alpha: false })!;
  }

  /** Begin downloading. Safe to call more than once. */
  load() {
    if (this.started) return;
    this.started = true;
    const order: number[] = [];
    const seen = new Set<number>();
    const add = (i: number) => {
      if (i < this.o.count && !seen.has(i)) {
        seen.add(i);
        order.push(i);
      }
    };
    for (const step of [16, 8, 4, 2, 1]) for (let i = 0; i < this.o.count; i += step) add(i);
    add(this.o.count - 1);
    let next = 0;
    const worker = async () => {
      while (next < order.length && !this.dead) {
        const i = order[next++];
        try {
          const r = await fetch(this.o.src(i), { signal: this.abort.signal });
          if (!r.ok) continue;
          this.blobs[i] = await r.blob();
          if (Math.abs(i - this.target) <= this.win) this.pump();
        } catch {
          /* aborted, or one frame failed: its neighbours cover for it */
        }
      }
    };
    for (let k = 0; k < PARALLEL; k++) void worker();
  }

  /** Move the playhead. `t` runs 0 to 1. */
  seek(t: number) {
    const i = Math.round(Math.min(1, Math.max(0, t)) * (this.o.count - 1));
    if (i === this.target && this.drawn === i) return;
    this.target = i;
    this.paint();
    this.pump();
  }

  destroy() {
    this.dead = true;
    this.abort.abort();
    this.bitmaps.forEach((b) => b.close());
    this.bitmaps.clear();
  }

  /** Decode the frames nearest the playhead first, and drop the ones left behind. */
  private pump() {
    if (this.dead) return;
    for (const [i, b] of this.bitmaps) {
      if (Math.abs(i - this.target) > this.win * 1.6 && i !== this.drawn) {
        b.close();
        this.bitmaps.delete(i);
      }
    }
    for (let d = 0; d <= this.win && this.decoding.size < 4; d++) {
      for (const i of d ? [this.target + d, this.target - d] : [this.target]) {
        const blob = this.blobs[i];
        if (!blob || this.bitmaps.has(i) || this.decoding.has(i)) continue;
        this.decoding.add(i);
        createImageBitmap(blob)
          .then((b) => {
            if (this.dead) return b.close();
            this.bitmaps.set(i, b);
            this.paint();
          })
          .catch(() => {})
          .finally(() => {
            this.decoding.delete(i);
            this.pump();
          });
      }
    }
  }

  /** Paint the decoded frame closest to the playhead, never a blank. */
  private paint() {
    let best = -1;
    for (const i of this.bitmaps.keys()) if (best < 0 || Math.abs(i - this.target) < Math.abs(best - this.target)) best = i;
    if (best < 0 || best === this.drawn) return;
    if (this.drawn >= 0 && Math.abs(best - this.target) > Math.abs(this.drawn - this.target)) return;
    const b = this.bitmaps.get(best)!;
    const { canvas } = this.o;
    if (canvas.width !== b.width || canvas.height !== b.height) {
      canvas.width = b.width;
      canvas.height = b.height;
    }
    this.ctx.drawImage(b, 0, 0);
    if (this.drawn < 0) this.o.onFirstDraw?.();
    this.drawn = best;
  }
}

/** Skip the film for visitors who asked the browser to save data. */
export const savesData = () => !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
export const pad3 = (i: number) => String(i).padStart(3, "0");
