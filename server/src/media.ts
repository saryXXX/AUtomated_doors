// Turns uploads into what the site shows. Output files never carry the camera's metadata
// (sharp drops EXIF, including GPS, unless asked to keep it).
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { config } from "./config.ts";
import type { Photo, Spin } from "./catalogue.ts";

sharp.cache(false);

export const ACCEPTED = new Set(["jpeg", "png", "webp", "avif", "tiff", "heif"]);
const UUID = /^[0-9a-f-]{36}$/;

export const originalsDir = (id: string) => (UUID.test(id) ? path.join(config.mediaDir, "originals", id) : bad());
export const publicDir = (id: string) => (UUID.test(id) ? path.join(config.mediaDir, "public", id) : bad());
const urlPath = (id: string, rel = "") => `media/u/${id}${rel ? `/${rel}` : ""}`;
function bad(): never {
  throw new Error("bad asset id");
}

/** Checks the bytes, not the file name: returns the image format or null. */
export async function sniff(file: string) {
  try {
    const m = await sharp(file).metadata();
    return m.format && ACCEPTED.has(m.format) && (m.width ?? 0) >= 400 && (m.height ?? 0) >= 300 ? m.format : null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------------------------
// One photo: three sizes, a focal point, and a default motion.

const PHOTO_WIDTHS = [480, 960, 1600];

export async function processPhoto(id: string, file: string): Promise<Omit<Photo, "alt">> {
  const out = publicDir(id);
  fs.mkdirSync(out, { recursive: true });
  const upright = await sharp(file).rotate().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = upright.info;
  const widths = PHOTO_WIDTHS.filter((w) => w < W).concat(W < 1600 ? [W] : []).slice(0, 3);
  for (const w of widths) await sharp(upright.data).resize({ width: w }).webp({ quality: 80, effort: 5 }).toFile(path.join(out, `${w}.webp`));
  const largest = widths[widths.length - 1];
  const height = Math.round((H / W) * largest);
  return {
    asset: id,
    src: urlPath(id, `${widths[Math.min(1, widths.length - 1)]}.webp`),
    srcSet: widths.map((w) => `${urlPath(id, `${w}.webp`)} ${w}w`).join(", "),
    width: largest,
    height,
    focal: await focalPoint(upright.data, W, H),
    motion: W / H > 1.3 ? "drift" : "push-in",
  };
}

/** The most salient spot (sharp's attention strategy: skin, saturation, edges), 0..1. */
async function focalPoint(img: Buffer, W: number, H: number) {
  const small = await sharp(img).resize({ width: 320, height: 320, fit: "inside" }).toBuffer({ resolveWithObject: true });
  const side = Math.round(Math.min(small.info.width, small.info.height) * 0.5);
  const { info } = await sharp(small.data).resize(side, side, { fit: "cover", position: sharp.strategy.attention }).toBuffer({ resolveWithObject: true });
  const ax = (info as { attentionX?: number }).attentionX;
  const ay = (info as { attentionY?: number }).attentionY;
  const round = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 1000) / 1000;
  if (typeof ax === "number" && typeof ay === "number") return { x: round(ax / small.info.width), y: round(ay / small.info.height) };
  return { x: 0.5, y: 0.5 * (H / W > 1 ? 0.8 : 1) };
}

// ---------------------------------------------------------------------------------------------
// A turntable set: photos taken around the door become a looping 360-degree film.

const SPIN_MAX = 72;
const SIZES = { d: [1400, 1120], m: [900, 720] } as const; // the same 5:4 frames as the rendered spins
const A = { w: 200, h: 160 }; // analysis size for steadying

type Frame = { file: string; W: number; H: number; gray: Buffer; lum: number };

/** Evenly picks at most `max` items, keeping the first and spacing the rest around the loop. */
export const sample = <T,>(xs: T[], max: number) => (xs.length <= max ? xs : Array.from({ length: max }, (_, i) => xs[Math.floor((i * xs.length) / max)]));

/**
 * Shift (in analysis pixels) that best lines `b` up with `a`: brute-force search over the central
 * region, by mean absolute difference. Small images and a small window keep this well under a second.
 */
export function bestShift(a: Buffer, b: Buffer, w: number, h: number, reach: number) {
  const x0 = Math.round(w * 0.2), x1 = Math.round(w * 0.8), y0 = Math.round(h * 0.2), y1 = Math.round(h * 0.8);
  let best = { dx: 0, dy: 0, cost: Infinity };
  for (let dy = -reach; dy <= reach; dy++)
    for (let dx = -reach; dx <= reach; dx++) {
      let cost = 0, n = 0;
      for (let y = y0; y < y1; y += 2) {
        const yy = y + dy;
        if (yy < 0 || yy >= h) continue;
        for (let x = x0; x < x1; x += 2) {
          const xx = x + dx;
          if (xx < 0 || xx >= w) continue;
          cost += Math.abs(a[y * w + x] - b[yy * w + xx]);
          n++;
        }
      }
      cost /= n || 1;
      if (cost < best.cost) best = { dx, dy, cost };
    }
  return best;
}

/**
 * Positions of each frame from the shifts between neighbours. `steps` has one entry per frame:
 * step i goes from frame i to frame i+1, and the last goes from the last frame back to the first.
 * Around a full turn they should add up to zero; what is left over is estimation error, spread
 * evenly. The result is centred on zero.
 */
export function loopOffsets(steps: { dx: number; dy: number }[]) {
  const n = steps.length;
  const ex = steps.reduce((s, p) => s + p.dx, 0) / n, ey = steps.reduce((s, p) => s + p.dy, 0) / n;
  const pos = [{ x: 0, y: 0 }];
  for (let i = 0; i < n - 1; i++) pos.push({ x: pos[i].x + steps[i].dx - ex, y: pos[i].y + steps[i].dy - ey });
  const mx = pos.reduce((s, p) => s + p.x, 0) / n, my = pos.reduce((s, p) => s + p.y, 0) / n;
  return pos.map((p) => ({ x: p.x - mx, y: p.y - my }));
}

export async function processSpin(id: string, files: string[], onProgress?: (done: number, total: number) => void): Promise<Omit<Spin, "asset">> {
  const picked = sample(files, SPIN_MAX);
  if (picked.length < 8) throw new Error("A turntable needs at least 8 photos.");

  // 1. Read each photo small, upright and grey, for steadying and exposure.
  const frames: Frame[] = [];
  for (const file of picked) {
    const meta = await sharp(file).rotate().metadata();
    const upright = meta.orientation && meta.orientation >= 5;
    const W = upright ? meta.height! : meta.width!, H = upright ? meta.width! : meta.height!;
    const g = await sharp(file).rotate().resize(A.w, A.h, { fit: "fill" }).grayscale().raw().toBuffer();
    frames.push({ file, W, H, gray: g, lum: g.reduce((s, v) => s + v, 0) / g.length });
  }
  const W = frames[0].W, H = frames[0].H;
  if (frames.some((f) => Math.abs(f.W / f.H - W / H) > 0.02)) throw new Error("All photos of a turntable must have the same shape (all landscape or all portrait).");

  // 2. Steady: estimate camera shake between neighbours, close the loop, keep the result centred.
  const reach = Math.round(A.w * 0.06);
  const steps = frames.map((f, i) => bestShift(f.gray, frames[(i + 1) % frames.length].gray, A.w, A.h, reach));
  const offs = loopOffsets(steps).map((o) => ({ x: (o.x * W) / A.w, y: (o.y * H) / A.h }));
  const maxX = Math.max(...offs.map((o) => Math.abs(o.x))), maxY = Math.max(...offs.map((o) => Math.abs(o.y)));

  // 3. The largest 5:4 box that stays inside every shifted frame.
  const availW = W - 2 * maxX, availH = H - 2 * maxY;
  const cw = Math.floor(Math.min(availW, (availH * 5) / 4)), ch = Math.floor((cw * 4) / 5);
  if (cw < 600) throw new Error("The photos move too much between shots to steady. Use a tripod or a fixed spot.");

  // 4. Even exposure: scale each frame's brightness toward the median.
  const median = [...frames.map((f) => f.lum)].sort((a, b) => a - b)[Math.floor(frames.length / 2)];

  const out = publicDir(id);
  for (const s of Object.keys(SIZES)) fs.mkdirSync(path.join(out, s), { recursive: true });
  for (const [i, f] of frames.entries()) {
    // Follow the content: if it drifted right in this frame, so does the crop.
    const left = Math.round(Math.min(W - cw, Math.max(0, (W - cw) / 2 + offs[i].x)));
    const top = Math.round(Math.min(H - ch, Math.max(0, (H - ch) / 2 + offs[i].y)));
    const gain = Math.min(1.25, Math.max(0.8, median / Math.max(1, f.lum)));
    const base = await sharp(f.file).rotate().extract({ left, top, width: cw, height: ch }).linear(gain, 0).toBuffer();
    const name = `${String(i).padStart(3, "0")}.webp`;
    for (const [s, [w, h]] of Object.entries(SIZES)) await sharp(base).resize(w, h).webp({ quality: s === "d" ? 78 : 74, effort: 4 }).toFile(path.join(out, s, name));
    onProgress?.(i + 1, frames.length);
  }
  // The backdrop strip behind the viewer, like the rendered spins' "edge" images.
  await sharp(path.join(out, "d", "000.webp")).extract({ left: 0, top: 0, width: 8, height: 1120 }).resize(4, 560, { fit: "fill" }).webp({ quality: 80 }).toFile(path.join(out, "edge.webp"));
  return { dir: urlPath(id), count: frames.length, edge: urlPath(id, "edge.webp") };
}

export function removeAsset(id: string) {
  fs.rmSync(publicDir(id), { recursive: true, force: true });
  fs.rmSync(originalsDir(id), { recursive: true, force: true });
}
