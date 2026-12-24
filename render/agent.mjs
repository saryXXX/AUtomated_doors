#!/usr/bin/env node
// GAAP render agent. Runs on a PC with a graphics card, Blender and ffmpeg.
// It asks the dashboard for render jobs, renders them in Blender, encodes them and hands the files in.
// It only makes outgoing HTTPS requests, so the PC needs no open port.
//
//   node render/agent.mjs --check     check Blender, the GPU, ffmpeg and the connection, then exit
//   node render/agent.mjs             wait for jobs and render them, until Ctrl+C
//   node render/agent.mjs --once      render one job if there is one, then exit
//   node render/agent.mjs --fast      small previews with few samples (to check a scene, not for the site)
//
// Settings come from render/agent.config.json (see agent.config.example.json) or the environment:
// GAAP_SERVER, GAAP_AGENT_TOKEN, BLENDER, FFMPEG, GAAP_SAMPLES.
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = new Set(process.argv.slice(2));
const FAST = args.has("--fast");

// ------------------------------------------------------------------ settings
const fileConfig = (() => {
  const file = path.join(HERE, "agent.config.json");
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
})();
const SERVER = (process.env.GAAP_SERVER ?? fileConfig.server ?? "").replace(/\/+$/, "");
const TOKEN = process.env.GAAP_AGENT_TOKEN ?? fileConfig.token ?? "";
const SAMPLES = Number(process.env.GAAP_SAMPLES ?? fileConfig.samples ?? 64);
const WORK = path.resolve(HERE, fileConfig.workDir ?? ".work");
const POLL_MS = 15_000;

function findBlender() {
  const given = process.env.BLENDER ?? fileConfig.blender;
  if (given) return given;
  if (process.platform === "win32") {
    const root = "C:/Program Files/Blender Foundation";
    const found = fs.existsSync(root)
      ? fs.readdirSync(root).filter((d) => fs.existsSync(path.join(root, d, "blender.exe")))
          .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))
      : [];
    if (found.length) return path.join(root, found[0], "blender.exe");
  }
  if (process.platform === "darwin" && fs.existsSync("/Applications/Blender.app")) return "/Applications/Blender.app/Contents/MacOS/Blender";
  return "blender";
}
const BLENDER = findBlender();
// A .mjs "Blender" is a stand-in script, used to test the agent on a machine without Blender.
const blender = (a, o) => (BLENDER.endsWith(".mjs") ? run(process.execPath, [BLENDER, ...a], o) : run(BLENDER, a, o));
const FFMPEG = process.env.FFMPEG ?? fileConfig.ffmpeg ?? "ffmpeg";

let stopping = false;
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

// ------------------------------------------------------------------ the dashboard
async function api(method, route, body) {
  const res = await fetch(SERVER + route, {
    method,
    headers: { authorization: `Bearer ${TOKEN}`, ...(body && !(body instanceof FormData) && { "content-type": "application/json" }) },
    body: body instanceof FormData ? body : body && JSON.stringify(body),
    signal: AbortSignal.timeout(body instanceof FormData ? 30 * 60_000 : 60_000),
  });
  if (res.status === 204) return null;
  const type = res.headers.get("content-type") ?? "";
  const data = type.includes("json") ? await res.json() : await res.arrayBuffer();
  if (!res.ok) throw Object.assign(new Error(data?.error ?? `${method} ${route}: HTTP ${res.status}`), { status: res.status });
  return data;
}

// ------------------------------------------------------------------ tools
function run(cmd, argv, { onLine, signal } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, argv, { stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
    const tail = [];
    const keep = (line) => {
      tail.push(line);
      if (tail.length > 40) tail.shift();
    };
    let buf = "";
    child.stdout.on("data", (d) => {
      buf += d;
      let i;
      while ((i = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, i).trimEnd();
        buf = buf.slice(i + 1);
        keep(line);
        onLine?.(line);
      }
    });
    child.stderr.on("data", (d) => String(d).split("\n").forEach((l) => l && keep(l)));
    const stop = () => child.kill();
    signal?.addEventListener("abort", stop, { once: true });
    child.on("error", reject);
    child.on("close", (code) => {
      signal?.removeEventListener("abort", stop);
      if (signal?.aborted) reject(Object.assign(new Error("cancelled"), { cancelled: true }));
      else if (code === 0) resolve(tail);
      else reject(new Error(`${path.basename(cmd)} exited with code ${code}:\n${tail.slice(-12).join("\n")}`));
    });
  });
}

const ffmpeg = (...a) => run(FFMPEG, ["-hide_banner", "-v", "error", "-y", ...a]);

async function check() {
  const problems = [];
  let probe = null;
  try {
    const lines = await blender(["-b", "--factory-startup", "-P", path.join(HERE, "blender", "probe.py")]);
    const line = lines.find((l) => l.startsWith("GAAP_PROBE "));
    probe = line && JSON.parse(line.slice(11));
    log(`Blender ${probe?.blender} at ${BLENDER}`);
    const gpus = Object.entries(probe?.gpus ?? {});
    if (gpus.length) log(`GPU: ${gpus.map(([k, v]) => `${k} ${v.join(", ")}`).join("; ")}`);
    else problems.push("Cycles found no GPU: renders will run on the CPU and take much longer. Update the graphics driver.");
    const [major, minor] = String(probe?.blender ?? "0.0").split(".").map(Number);
    if (major < 4 || (major === 4 && minor < 2)) problems.push(`Blender ${probe?.blender} is too old: install 4.2 LTS or later from blender.org.`);
  } catch (e) {
    problems.push(`Blender did not start (${BLENDER}): ${e.message.split("\n")[0]}. Install it from blender.org or set "blender" in agent.config.json.`);
  }
  try {
    const encoders = execFileSync(FFMPEG, ["-hide_banner", "-encoders"], { encoding: "utf8" });
    for (const enc of ["libx264", "libvpx-vp9", "libwebp"]) if (!new RegExp(`\\s${enc}\\s`).test(encoders)) problems.push(`ffmpeg has no ${enc} encoder: install a full build (winget install Gyan.FFmpeg).`);
    log(`ffmpeg at ${FFMPEG}`);
  } catch {
    problems.push(`ffmpeg was not found (${FFMPEG}): install it (winget install Gyan.FFmpeg) or set "ffmpeg" in agent.config.json.`);
  }
  if (!SERVER || !TOKEN) problems.push("Set server and token in render/agent.config.json (the token is shown once, when an admin adds this PC under Render agents).");
  else {
    try {
      const me = await api("POST", "/api/agent/hello", { info: { host: os.hostname(), platform: `${os.platform()} ${os.release()}`, cpus: os.cpus().length, ...probe } });
      log(`Connected to ${SERVER} as "${me.name}".`);
    } catch (e) {
      problems.push(`The dashboard refused the connection: ${e.message}`);
    }
  }
  return { problems, probe };
}

// ------------------------------------------------------------------ one job
async function render(job) {
  const dir = path.join(WORK, `job-${job.id}`);
  const out = path.join(dir, "out");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "job.json"), JSON.stringify(job.input));

  const cancel = new AbortController();
  let progress = 0;
  let lastSent = 0;
  const report = async (p, force = false) => {
    progress = p;
    if (!force && Date.now() - lastSent < 5000) return;
    lastSent = Date.now();
    try {
      const r = await api("POST", `/api/agent/jobs/${job.id}/progress`, { progress: Math.round(p) });
      if (r?.cancel) cancel.abort();
    } catch (e) {
      log(`progress not sent: ${e.message}`);
    }
  };
  // Keep the job alive while ffmpeg or the upload runs, which print no progress.
  const heartbeat = setInterval(() => report(progress, true), 60_000);

  try {
    const blenderArgs = ["-b", "--factory-startup", "-P"];
    if (job.kind === "spin") {
      blenderArgs.push(path.join(HERE, "blender", "door.py"), "--", "--job", path.join(dir, "job.json"), "--out", out, "--samples", String(SAMPLES));
    } else {
      const photo = Buffer.from(await api("GET", `/api/agent/jobs/${job.id}/input`));
      fs.writeFileSync(path.join(dir, "photo.webp"), photo);
      await ffmpeg("-i", path.join(dir, "photo.webp"), path.join(dir, "photo.png"));
      blenderArgs.push(path.join(HERE, "blender", "clip.py"), "--", "--job", path.join(dir, "job.json"), "--photo", path.join(dir, "photo.png"), "--out", out);
    }
    if (FAST) blenderArgs.push("--fast");
    log(`job ${job.id}: ${job.kind} for ${job.productSlug}, rendering in Blender`);
    const started = Date.now();
    await blender(blenderArgs, {
      signal: cancel.signal,
      onLine(line) {
        const m = /^GAAP_PROGRESS (\d+) (\d+)/.exec(line);
        if (m) {
          const [done, total] = [Number(m[1]), Number(m[2])];
          const left = ((Date.now() - started) / done) * (total - done);
          process.stdout.write(`\r  frame ${done}/${total}, about ${Math.ceil(left / 60_000)} min left   `);
          report((done / total) * 88);
        } else if (line.startsWith("GAAP_DEVICE")) log(`  rendering on ${line.slice(12)}`);
      },
    });
    process.stdout.write("\n");
    if (cancel.signal.aborted) throw Object.assign(new Error("cancelled"), { cancelled: true });

    log(`job ${job.id}: encoding`);
    await report(90, true);
    const info = JSON.parse(fs.readFileSync(path.join(out, "render.json"), "utf8"));
    const ship = path.join(dir, "ship");
    fs.rmSync(ship, { recursive: true, force: true });
    const base = job.kind === "spin" ? "film" : "clip";
    const seq = path.join(out, base, "%04d.png");
    const frames = info[base];
    if (job.kind === "spin") {
      for (const [sub, scale, q] of [["d", "1400:1120", 78], ["m", "900:720", 74]]) {
        fs.mkdirSync(path.join(ship, sub), { recursive: true });
        await ffmpeg("-i", path.join(out, "drag", "%03d.png"), "-vf", `scale=${scale}:flags=lanczos`, "-c:v", "libwebp", "-quality", String(q),
          "-compression_level", "6", "-start_number", "0", path.join(ship, sub, "%03d.webp"));
      }
    }
    fs.mkdirSync(ship, { recursive: true });
    const input = ["-framerate", String(info.fps), "-i", seq];
    await ffmpeg(...input, "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-pix_fmt", "yuv420p", "-g", String(info.fps * 2), "-movflags", "+faststart", "-an", path.join(ship, `${base}.mp4`));
    await report(94, true);
    await ffmpeg(...input, "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "32", "-row-mt", "1", "-deadline", "good", "-cpu-used", "2", "-pix_fmt", "yuv420p", "-an", path.join(ship, `${base}.webm`));
    await ffmpeg("-i", path.join(out, base, "0000.png"), "-c:v", "libwebp", "-quality", "82", "-frames:v", "1", path.join(ship, "poster.webp"));
    if (cancel.signal.aborted) throw Object.assign(new Error("cancelled"), { cancelled: true });

    log(`job ${job.id}: uploading`);
    await report(97, true);
    const form = new FormData();
    form.append("meta", JSON.stringify({ seconds: frames / info.fps, width: info.width, height: info.height }));
    const add = async (rel, type) => form.append(rel, await fs.openAsBlob(path.join(ship, rel), { type }), path.basename(rel));
    if (job.kind === "spin") {
      for (const sub of ["d", "m"]) for (const f of fs.readdirSync(path.join(ship, sub)).sort()) await add(`${sub}/${f}`, "image/webp");
    }
    await add(`${base}.mp4`, "video/mp4");
    await add(`${base}.webm`, "video/webm");
    await add("poster.webp", "image/webp");
    await api("POST", `/api/agent/jobs/${job.id}/result`, form);
    log(`job ${job.id}: done in ${Math.round((Date.now() - started) / 60_000)} min. It goes live with the next publish.`);
    fs.rmSync(dir, { recursive: true, force: true });
  } catch (e) {
    process.stdout.write("\n");
    if (stopping) {
      // Ctrl+C also stops Blender. The frames stay on disk; the dashboard hands the job out again
      // after about 10 minutes, and this PC resumes from the last finished frame.
      log(`job ${job.id}: stopped. It is handed out again in about 10 minutes.`);
      return;
    }
    if (e.cancelled) {
      log(`job ${job.id}: cancelled in the dashboard`);
      fs.rmSync(dir, { recursive: true, force: true });
      return;
    }
    log(`job ${job.id} failed: ${e.message}`);
    await api("POST", `/api/agent/jobs/${job.id}/fail`, { error: e.message.slice(0, 1800) }).catch(() => {});
    fs.rmSync(dir, { recursive: true, force: true });
  } finally {
    clearInterval(heartbeat);
  }
}

// ------------------------------------------------------------------ main
const { problems } = await check();
for (const p of problems) log(`! ${p}`);
if (args.has("--check")) process.exit(problems.length ? 1 : 0);
if (!SERVER || !TOKEN || problems.some((p) => /did not start|not found|refused/.test(p))) process.exit(1);

process.on("SIGINT", () => {
  if (stopping) process.exit(130);
  stopping = true;
  log("Stopping.");
});

log(`Waiting for render jobs (checks every ${POLL_MS / 1000} s).`);
while (!stopping) {
  let job = null;
  try {
    job = await api("POST", "/api/agent/claim");
  } catch (e) {
    log(`could not reach the dashboard: ${e.message}`);
  }
  if (job) await render(job);
  else if (args.has("--once")) break;
  if (args.has("--once") && job) break;
  if (!job) await sleep(POLL_MS);
}
