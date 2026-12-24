import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "gaap-media-"));
process.env.MEDIA_DIR = tmp;
const { processSpin, processPhoto, bestShift, loopOffsets, sniff, publicDir } = await import("../src/media.ts");

const spinSrc = new URL("../../public/media/spin/sliding-d/", import.meta.url);
const id = "00000000-0000-4000-8000-000000000001";

test("loop offsets close the loop and centre on zero", () => {
  // Three frames, each 2 px right of the previous, and the step back to the first: -4.
  const o = loopOffsets([{ dx: 2, dy: 0 }, { dx: 2, dy: 0 }, { dx: -4, dy: 0 }]);
  assert.equal(o.length, 3);
  assert.deepEqual(o.map((p) => Math.round(p.x)), [-2, 0, 2]);
  assert.ok(Math.abs(o.reduce((s, p) => s + p.x, 0)) < 1e-9);
});

test("a shaky, unevenly lit turntable set comes out steady and even", async () => {
  const dir = path.join(tmp, "in");
  fs.mkdirSync(dir);
  const shakes: { x: number; y: number }[] = [];
  const files: string[] = [];
  for (let i = 0; i < 24; i++) {
    // The same frame each time, so any movement left in the output is shake, not the door turning.
    const frame = fs.readFileSync(new URL("000.webp", spinSrc));
    const s = { x: Math.round(Math.sin(i * 1.7) * 60), y: Math.round(Math.cos(i * 2.3) * 40) };
    shakes.push(s);
    // A "photo": the frame enlarged on a 2400x1920 canvas, shifted by the shake, a little lighter or darker.
    const big = await sharp(frame).resize(2100, 1680).linear(i % 3 === 0 ? 1.15 : i % 3 === 1 ? 0.9 : 1, 0).toBuffer();
    const f = path.join(dir, `IMG_${String(i + 1).padStart(4, "0")}.jpg`);
    await sharp({ create: { width: 2400, height: 1920, channels: 3, background: "#e8e4dc" } })
      .composite([{ input: big, left: 150 + s.x, top: 120 + s.y }]).jpeg({ quality: 90 }).toFile(f);
    files.push(f);
  }
  assert.equal(await sniff(files[0]), "jpeg");
  const t0 = Date.now();
  const spin = await processSpin(id, files);
  const secs = (Date.now() - t0) / 1000;
  assert.equal(spin.count, 24);
  assert.equal(spin.dir, `media/u/${id}`);
  const meta = await sharp(path.join(publicDir(id), "d", "000.webp")).metadata();
  assert.deepEqual([meta.width, meta.height], [1400, 1120]);
  const m = await sharp(path.join(publicDir(id), "m", "023.webp")).metadata();
  assert.deepEqual([m.width, m.height], [900, 720]);

  // Residual shake: compare each output frame's background corner position with the first, via the same matcher.
  const gray = (f: string) => sharp(f).resize(200, 160, { fit: "fill" }).grayscale().raw().toBuffer();
  const first = await gray(path.join(publicDir(id), "d", "000.webp"));
  let worstIn = 0, worstOut = 0;
  for (let i = 1; i < 24; i++) {
    const out = bestShift(first, await gray(path.join(publicDir(id), "d", `${String(i).padStart(3, "0")}.webp`)), 200, 160, 12);
    worstOut = Math.max(worstOut, Math.hypot(out.dx, out.dy));
    worstIn = Math.max(worstIn, Math.hypot(((shakes[i].x - shakes[0].x) * 200) / 2400, ((shakes[i].y - shakes[0].y) * 160) / 1920));
  }
  const lums = await Promise.all(Array.from({ length: 24 }, async (_, i) => (await sharp(path.join(publicDir(id), "m", `${String(i).padStart(3, "0")}.webp`)).stats()).channels[1].mean));
  const spread = Math.max(...lums) - Math.min(...lums);
  console.log(`spin: ${secs.toFixed(1)} s, shake in ${worstIn.toFixed(1)} px -> out ${worstOut.toFixed(1)} px (analysis scale), brightness spread ${spread.toFixed(1)}`);
  assert.ok(worstOut <= 2.5, `still shaky: ${worstOut}`);
  assert.ok(spread < 18, `uneven exposure: ${spread}`);
});

test("a photo gets sizes, a focal point and a motion", async () => {
  const f = path.join(tmp, "photo.jpg");
  await sharp(fs.readFileSync(new URL("../../public/media/spin/sliding-d/000.webp", import.meta.url))).resize(2000, 1600).jpeg().toFile(f);
  const pid = "00000000-0000-4000-8000-000000000002";
  const p = await processPhoto(pid, f);
  assert.equal(p.width, 1600);
  assert.equal(p.srcSet.split(",").length, 3);
  assert.ok(p.focal.x > 0 && p.focal.x < 1 && p.focal.y > 0 && p.focal.y < 1);
  assert.equal(p.motion, "push-in");
  const out = await sharp(path.join(publicDir(pid), "1600.webp")).metadata();
  assert.equal(out.exif, undefined, "camera metadata must be dropped");
});

test("files that are not images are refused", async () => {
  const f = path.join(tmp, "fake.jpg");
  fs.writeFileSync(f, "<script>alert(1)</script>");
  assert.equal(await sniff(f), null);
});
