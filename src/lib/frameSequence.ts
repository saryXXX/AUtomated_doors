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
  /** Opening frames fetched early, complete, for a move that plays on its own. */
  lead?: number;
  onLeadReady?: () => void;
  /** The last frame leads back into the first, as in a full turn of a turntable. */
  loop?: boolean;
}

const PARALLEL = 6;

export class FrameSequence {
  private blobs: (Blob | undefined)[];
  private bitmaps = new Map<number, ImageBitmap>();
  private decoding = new Set<number>();
  private resting = false;
  /** Films still downloading. While one of them is on screen, those off screen wait their turn. */
  private static loading = new Set<FrameSequence>();
  private lost = new Set<number>();
  private ctx: CanvasRenderingContext2D;
  private abort = new AbortController();
  private target = 0;
  private drawn = -1;
  private shown = false;
  /** Fractional playhead while two neighbouring frames are being mixed. */
  private mix: number | null = null;
  private dead = false;
  private started = false;
  /** Frame request of a settle in progress, cancelled by any new seek. */
  private settling = 0;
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
    FrameSequence.loading.add(this);
    const order: number[] = [];
    const seen = new Set<number>();
    const add = (i: number) => {
      if (i < this.o.count && !seen.has(i)) {
        seen.add(i);
        order.push(i);
      }
    };
    for (let i = 0; i < this.o.count; i += 16) add(i);
    for (let i = 0; i < (this.o.lead ?? 0); i++) add(i);
    for (const step of [8, 4, 2, 1]) for (let i = 0; i < this.o.count; i += step) add(i);
    add(this.o.count - 1);
    let next = 0;
    const worker = async () => {
      while (next < order.length && !this.dead) {
        while (this.mustWait()) await new Promise((r) => setTimeout(r, 120));
        if (next >= order.length || this.dead) return;
        const i = order[next++];
        const blob = await this.fetchFrame(i);
        if (this.dead) return;
        if (blob) this.blobs[i] = blob;
        else this.lost.add(i); // its neighbours cover for it
        if (this.o.lead && i < this.o.lead && this.leadReady()) this.o.onLeadReady?.();
        if (this.dist(i, this.target) <= this.win) this.pump();
      }
    };
    void Promise.all(Array.from({ length: PARALLEL }, worker)).then(() => {
      FrameSequence.loading.delete(this);
    });
  }

  /** Frames apart, the short way round when the film loops. */
  private dist(a: number, b: number) {
    const d = Math.abs(a - b);
    return this.o.loop ? Math.min(d, this.o.count - d) : d;
  }

  private wrap(i: number) {
    const n = this.o.count;
    return this.o.loop ? ((i % n) + n) % n : i;
  }

  /**
   * For a looping film: `turn` is a position in turns (any number, 1 is the whole film), always
   * mixed between neighbouring frames so the motion runs at the screen's rate, not the film's.
   */
  seekTurn(turn: number) {
    this.stopSettle();
    this.resting = false;
    const n = this.o.count;
    const f = (((turn % 1) + 1) % 1) * n;
    this.mix = f;
    this.target = Math.round(f) % n;
    if (!this.paintMix()) this.paint();
    this.pump();
  }

  private mustWait() {
    if (this.dead || this.onScreen()) return false;
    for (const other of FrameSequence.loading) if (other !== this && other.onScreen()) return true;
    return false;
  }

  private onScreen() {
    const { canvas } = this.o;
    const r = canvas.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight && r.width > 0 && getComputedStyle(canvas).visibility === "visible";
  }

  /** Busy hosts refuse the odd request, so a frame gets three tries before it is given up. */
  private async fetchFrame(i: number) {
    for (let attempt = 0; attempt < 3 && !this.dead; attempt++) {
      if (attempt) await new Promise((r) => setTimeout(r, 400 * attempt));
      try {
        const r = await fetch(this.o.src(i), { signal: this.abort.signal });
        if (r.ok) return await r.blob();
      } catch {
        /* aborted or offline: the loop decides */
      }
    }
    return undefined;
  }

  /** Every opening frame has arrived, or has been given up on. */
  leadReady() {
    for (let i = 0; i < (this.o.lead ?? 0); i++) if (!this.blobs[i] && !this.lost.has(i)) return false;
    return true;
  }

  /**
   * Move the playhead. `t` runs 0 to 1. With `blend`, neighbouring frames are mixed, so a
   * slow time-based move runs at the screen's own rate instead of the film's.
   */
  seek(t: number, blend = false) {
    this.stopSettle();
    this.resting = false;
    const f = Math.min(1, Math.max(0, t)) * (this.o.count - 1);
    const i = Math.round(f);
    this.mix = blend ? f : null;
    if (blend && this.paintMix()) {
      this.target = i;
      this.pump();
      return;
    }
    if (i === this.target && this.drawn === i && this.bitmaps.has(i)) return;
    this.target = i;
    this.paint();
    this.pump();
  }

  /**
   * The scroll has come to rest between two frames. A mix of two frames held still reads as a
   * double image, so the fainter one fades out over `ms` and the nearest frame is left sharp.
   */
  settle(ms = 180) {
    this.stopSettle();
    if (this.mix === null || this.dead || this.resting) return;
    const lo = Math.floor(this.mix) % this.o.count;
    const hi = this.o.loop ? (lo + 1) % this.o.count : Math.min(lo + 1, this.o.count - 1);
    const k = this.mix - Math.floor(this.mix);
    const [keep, fade] = k < 0.5 ? [lo, hi] : [hi, lo];
    const a = this.bitmaps.get(keep);
    const b = this.bitmaps.get(fade);
    this.mix = null;
    this.target = keep;
    if (!a || !b) return this.paint();
    const from = Math.min(k, 1 - k);
    const t0 = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / ms);
      this.draw(a);
      const alpha = from * (1 - p) * (1 - p);
      if (alpha > 0.004) {
        this.ctx.globalAlpha = alpha;
        this.ctx.drawImage(b, 0, 0);
        this.ctx.globalAlpha = 1;
      }
      this.drawn = keep;
      this.settling = p < 1 ? requestAnimationFrame(step) : 0;
    };
    this.settling = requestAnimationFrame(step);
  }

  private stopSettle() {
    if (this.settling) cancelAnimationFrame(this.settling);
    this.settling = 0;
  }

  /** Off stage: keep the frame on the canvas and the downloads, free the decoded neighbours. */
  rest() {
    if (this.resting) return;
    this.stopSettle();
    this.resting = true;
    this.bitmaps.forEach((b) => b.close());
    this.bitmaps.clear();
  }

  destroy() {
    this.dead = true;
    this.stopSettle();
    FrameSequence.loading.delete(this);
    this.abort.abort();
    this.bitmaps.forEach((b) => b.close());
    this.bitmaps.clear();
  }

  /** Decode the frames nearest the playhead first, and drop the ones left behind. */
  private pump() {
    if (this.dead || this.resting) return;
    for (const [i, b] of this.bitmaps) {
      if (this.dist(i, this.target) > this.win * 1.6 && i !== this.drawn && !this.mixing(i)) {
        b.close();
        this.bitmaps.delete(i);
      }
    }
    for (let d = 0; d <= this.win && this.decoding.size < 4; d++) {
      for (const i of (d ? [this.target + d, this.target - d] : [this.target]).map((k) => this.wrap(k))) {
        const blob = this.blobs[i];
        if (!blob || this.bitmaps.has(i) || this.decoding.has(i)) continue;
        this.decoding.add(i);
        createImageBitmap(blob)
          .then((b) => {
            if (this.dead || this.resting) return b.close();
            this.bitmaps.set(i, b);
            if (!this.paintMix()) this.paint();
          })
          .catch(() => {})
          .finally(() => {
            this.decoding.delete(i);
            this.pump();
          });
      }
    }
  }

  /** The two frames being mixed are never dropped mid-mix. */
  private mixing(i: number) {
    if (this.mix === null) return false;
    const lo = Math.floor(this.mix) % this.o.count;
    return i === lo || i === this.wrap(lo + 1);
  }

  private paintMix() {
    if (this.mix === null) return false;
    const lo = Math.floor(this.mix) % this.o.count;
    const a = this.bitmaps.get(lo);
    const b = this.bitmaps.get(this.o.loop ? (lo + 1) % this.o.count : Math.min(lo + 1, this.o.count - 1));
    if (!a || !b) return false;
    this.draw(a);
    const k = this.mix - Math.floor(this.mix);
    if (k > 0.004) {
      this.ctx.globalAlpha = k;
      this.ctx.drawImage(b, 0, 0);
      this.ctx.globalAlpha = 1;
    }
    this.drawn = k > 0.004 ? -2 : lo;
    return true;
  }

  private draw(b: ImageBitmap) {
    const { canvas } = this.o;
    if (canvas.width !== b.width || canvas.height !== b.height) {
      canvas.width = b.width;
      canvas.height = b.height;
    }
    this.ctx.drawImage(b, 0, 0);
    if (!this.shown) {
      this.shown = true;
      this.o.onFirstDraw?.();
    }
  }

  /** Paint the decoded frame closest to the playhead, never a blank. */
  private paint() {
    let best = -1;
    for (const i of this.bitmaps.keys()) if (best < 0 || this.dist(i, this.target) < this.dist(best, this.target)) best = i;
    if (best < 0 || best === this.drawn) return;
    if (this.drawn >= 0 && this.dist(best, this.target) > this.dist(this.drawn, this.target)) return;
    this.draw(this.bitmaps.get(best)!);
    this.drawn = best;
  }
}

/** Skip the film for visitors who asked the browser to save data. */
type Connection = { saveData?: boolean; effectiveType?: string };
const connection = () => (navigator as Navigator & { connection?: Connection }).connection;

/**
 * Data Saver is on, or the connection is 2G: films are skipped and their stills shown instead.
 * Browsers without the Network Information API (Safari, Firefox) report nothing, so they get films.
 */
export const savesData = () => {
  const c = connection();
  return !!c?.saveData || c?.effectiveType === "2g" || c?.effectiveType === "slow-2g";
};

/** A 3G-class connection or worse: large films use their lighter set, and wait until the visitor engages. */
export const slowNet = () => savesData() || connection()?.effectiveType === "3g";

/**
 * Resolves when the visitor first scrolls, touches, clicks or presses a key, or after `ms`,
 * so a large download never competes with the page's own first paint and code.
 */
export const whenEngaged = (ms: number) =>
  new Promise<void>((resolve) => {
    const events = ["scroll", "wheel", "pointerdown", "touchstart", "keydown"] as const;
    const done = () => {
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, done, true));
      resolve();
    };
    const timer = setTimeout(done, ms);
    events.forEach((e) => window.addEventListener(e, done, { capture: true, passive: true }));
  });
export const pad3 = (i: number) => String(i).padStart(3, "0");
