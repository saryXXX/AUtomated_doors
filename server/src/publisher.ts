// The publisher: builds the site from the current catalogue and switches it live atomically.
// One copy runs. It builds when someone presses Publish, and on start when the site code changed.
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "./config.ts";
import { prisma, seedCatalogue } from "./db.ts";
import { sha256 } from "./lib/crypto.ts";
import { catalogue } from "./routes/products.ts";

const KEEP = 5;
const releases = path.join(config.siteDir, "releases");
const current = path.join(config.siteDir, "current");
const work = path.resolve(process.env.WORK_DIR ?? path.join(config.siteDir, "..", "work"));
const SKIP = new Set(["node_modules", ".git", "dist", "dist-admin", "server", "scrollcraft", ".data", ".claude", "admin"]);

function copySource(from: string, to: string) {
  fs.rmSync(to, { recursive: true, force: true });
  fs.cpSync(from, to, {
    recursive: true,
    filter: (src) => {
      const rel = path.relative(from, src).split(path.sep);
      if (rel[0] && SKIP.has(rel[0])) return false;
      if (rel[0] === "public" && rel[1] === "media") return false; // served by the web image, not per release
      return true;
    },
  });
  fs.symlinkSync(path.join(from, "node_modules"), path.join(to, "node_modules"), process.platform === "win32" ? "junction" : "dir");
}

function run(cmd: string, args: string[], cwd: string, env: NodeJS.ProcessEnv, log: string[]) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn(cmd, args, { cwd, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
    const keep = (b: Buffer) => log.push(...b.toString().split(/\r?\n/).filter(Boolean).map((l) => l.replace(/\x1b\[[0-9;]*m/g, "")));
    child.stdout.on("data", keep);
    child.stderr.on("data", keep);
    const timer = setTimeout(() => child.kill("SIGKILL"), 5 * 60_000);
    child.on("close", (code) => {
      clearTimeout(timer);
      code === 0 ? resolve() : reject(new Error(`${path.basename(args[0] ?? cmd)} exited with ${code}`));
    });
  });
}

function switchTo(release: string) {
  const next = `${current}.next`;
  fs.rmSync(next, { force: true });
  if (process.platform === "win32") fs.symlinkSync(path.join(releases, release), next, "junction");
  else fs.symlinkSync(path.join("releases", release), next);
  fs.renameSync(next, current); // atomic on Linux: visitors see the old site or the new one, never half
}

function prune(live: string) {
  const all = fs.readdirSync(releases).sort();
  for (const old of all.slice(0, Math.max(0, all.length - KEEP))) if (old !== live) fs.rmSync(path.join(releases, old), { recursive: true, force: true });
}

export async function build(id: number) {
  const log: string[] = [];
  const started = Date.now();
  try {
    const products = await catalogue();
    const content = JSON.stringify({ version: 1, products }, null, 2) + "\n";
    const contentHash = Buffer.from(sha256(content)).toString("hex").slice(0, 10);
    const stamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
    const release = `${stamp}-${config.codeVersion.slice(0, 7)}-${contentHash}`;
    await prisma.publish.update({ where: { id }, data: { codeVersion: config.codeVersion, contentHash, release } });

    const src = path.join(work, "src");
    copySource(config.siteSource, src);
    fs.writeFileSync(path.join(src, "content", "catalogue.json"), content);
    const out = path.join(work, "out");
    fs.rmSync(out, { recursive: true, force: true });
    // VITE_STATS: builds made here count visits for the dashboard (the GitHub Pages copy does not).
    // runner: the config is evaluated in memory; the default writes a temp file into node_modules, read-only in the image.
    // Vite 9 drops runner: then give vite.config.ts and the files it imports .ts extensions and use native.
    const env = { BASE_PATH: "/", SITE_URL: config.siteUrl, NODE_ENV: "production", VITE_STATS: "1" };
    log.push(`Building ${products.length} products for ${config.siteUrl}`);
    await run(process.execPath, [path.join(src, "node_modules", "vite", "bin", "vite.js"), "build", "--configLoader", "runner", "--outDir", out, "--emptyOutDir", "--logLevel", "warn"], src, env, log);
    await run(process.execPath, [path.join(src, "scripts", "check-dist.mjs")], src, {
      ...env, DIST_DIR: out, MEDIA_UPLOADS: path.join(config.mediaDir, "public"), STATIC_ROOT: path.join(config.siteSource, "public"),
    }, log);
    fs.writeFileSync(path.join(out, "version.json"), JSON.stringify({ code: config.codeVersion, content: contentHash, release, builtAt: new Date().toISOString() }) + "\n");

    fs.mkdirSync(releases, { recursive: true });
    fs.renameSync(out, path.join(releases, release));
    switchTo(release);
    prune(release);
    log.push(`Live: ${release} (${((Date.now() - started) / 1000).toFixed(0)} s)`);
    await prisma.publish.update({ where: { id }, data: { status: "live", finishedAt: new Date(), log: log.slice(-80).join("\n") } });
    console.log(`publish ${id} live as ${release}`);
  } catch (e) {
    log.push(`Failed: ${e instanceof Error ? e.message : String(e)}`);
    await prisma.publish.update({ where: { id }, data: { status: "failed", finishedAt: new Date(), log: log.slice(-80).join("\n") } });
    console.error(`publish ${id} failed:\n${log.slice(-20).join("\n")}`);
  }
}

async function claim() {
  const rows = await prisma.$queryRaw<{ id: number }[]>`
    update publishes set status = 'building', started_at = now()
    where id = (select id from publishes where status = 'queued' order by id for update skip locked limit 1)
    returning id`;
  return rows[0]?.id ?? null;
}

/** On start: a publish that was building when the publisher stopped failed; new site code needs a build. */
export async function prepare() {
  await prisma.publish.updateMany({ where: { status: "building" }, data: { status: "failed", finishedAt: new Date(), log: "Interrupted: the publisher restarted." } });
  const live = await prisma.publish.findFirst({ where: { status: "live" }, orderBy: { id: "desc" } });
  const hasSite = fs.existsSync(path.join(current, "index.html"));
  const queued = await prisma.publish.findFirst({ where: { status: "queued" } });
  if (!queued && (!hasSite || live?.codeVersion !== config.codeVersion))
    await prisma.publish.create({ data: { reason: hasSite ? `Site code updated to ${config.codeVersion.slice(0, 7)}` : "First build" } });
}

async function main() {
  // The API applies migrations; wait for them.
  for (;;) {
    try {
      await prisma.publish.findFirst();
      break;
    } catch {
      console.log("publisher: waiting for the database");
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
  await seedCatalogue(); // a new database: never build the site from an empty catalogue
  await prepare();
  let stop = false;
  for (const s of ["SIGTERM", "SIGINT"] as const) process.on(s, () => (stop = true));
  console.log(`publisher ${config.codeVersion} ready, site in ${config.siteDir}`);
  while (!stop) {
    const id = await claim().catch(() => null);
    if (id) await build(id);
    else await new Promise((r) => setTimeout(r, 2000));
  }
  await prisma.$disconnect();
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
