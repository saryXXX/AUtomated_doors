// Background work, claimed from the jobs table with FOR UPDATE SKIP LOCKED, so any number of API
// copies can run workers without doing a job twice. A job whose worker died is retried.
import fs from "node:fs";
import path from "node:path";
import { json, prisma } from "./db.ts";
import { originalsDir, processPhoto, processSpin, removeAsset } from "./media.ts";
import type { Product } from "./catalogue.ts";
import { mailJobFailed, runMailJob } from "./requests.ts";

type Job = { id: number; kind: string; payload: { asset: string; event?: number; notify?: string }; attempts: number };

export const enqueue = (kind: "photo" | "spin", asset: string) => prisma.job.create({ data: { kind, payload: { asset } } });
/** An email: a reply to a request (its event), or the alert for a new request. */
export const enqueueMail = (payload: { event: number } | { notify: string }) => prisma.job.create({ data: { kind: "mail", payload } });

async function run(job: Job) {
  if (job.kind === "mail") return runMailJob(job.payload);
  const id = job.payload.asset;
  await prisma.mediaAsset.update({ where: { id }, data: { status: "processing" } });
  const dir = originalsDir(id);
  const files = fs.readdirSync(dir).sort().map((f) => path.join(dir, f));
  let meta: object;
  if (job.kind === "photo") meta = await processPhoto(id, files[0]);
  else {
    let last = 0;
    meta = await processSpin(id, files, async (done, total) => {
      if (Date.now() - last < 1000 && done < total) return;
      last = Date.now();
      await prisma.mediaAsset.update({ where: { id }, data: { meta: json({ files: files.length, progress: Math.round((done / total) * 100) }) } });
    });
  }
  await prisma.mediaAsset.update({ where: { id }, data: { status: "ready", error: null, meta: json({ ...meta, progress: 100 }) } });
}

async function claim(): Promise<Job | null> {
  const rows = await prisma.$queryRaw<Job[]>`
    update jobs set status = 'running', locked_at = now(), attempts = attempts + 1
    where id = (select id from jobs where status = 'queued' and run_after <= now() order by id for update skip locked limit 1)
    returning id, kind, payload, attempts`;
  return rows[0] ?? null;
}

let stopping = false;
export const stopWorker = () => void (stopping = true);
const PERMANENT = /needs at least|same shape|move too much|not set up|Invalid login|EAUTH/;
// Mail: retries 1, 5 and 15 minutes apart (a mail server can be down for a while). Media: 30 seconds.
const retryIn = (job: Job) => (job.kind === "mail" ? [60_000, 300_000, 900_000][job.attempts - 1] ?? 900_000 : 30_000);
const maxAttempts = (job: Job) => (job.kind === "mail" ? 4 : 3);

export async function worker() {
  while (!stopping) {
    // Jobs whose worker vanished (a pod restarted) go back in the queue after 10 minutes.
    await prisma.job.updateMany({ where: { status: "running", lockedAt: { lt: new Date(Date.now() - 10 * 60_000) } }, data: { status: "queued" } }).catch(() => {});
    const job = await claim().catch(() => null);
    if (!job) {
      await new Promise((r) => setTimeout(r, 1500));
      continue;
    }
    try {
      await run(job);
      await prisma.job.update({ where: { id: job.id }, data: { status: "done" } });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      const final = job.attempts >= maxAttempts(job) || PERMANENT.test(msg);
      await prisma.job.update({ where: { id: job.id }, data: { status: final ? "failed" : "queued", error: msg, runAfter: new Date(Date.now() + retryIn(job)) } });
      if (final && job.kind === "mail") await mailJobFailed(job.payload, msg).catch(() => {});
      else if (final) await prisma.mediaAsset.update({ where: { id: job.payload.asset }, data: { status: "failed", error: msg } });
      console.error(`job ${job.id} (${job.kind}) failed: ${msg}`);
    }
  }
}

/** Every media asset a product refers to, including rendered spins and photo clips. */
export async function usedAssets() {
  const used = new Set<string>();
  for (const { data } of await prisma.product.findMany({ select: { data: true } })) {
    const p = data as unknown as Product;
    p.photos?.forEach((x) => (used.add(x.asset), x.clip && used.add(x.clip.asset)));
    if (p.spin) used.add(p.spin.asset);
    if (p.film) used.add(p.film.asset);
  }
  return used;
}

/** Uploads never attached to a product are removed after a week. */
export async function cleanOrphans() {
  const used = await usedAssets();
  const old = await prisma.mediaAsset.findMany({ where: { createdAt: { lt: new Date(Date.now() - 7 * 86400_000) }, status: { in: ["ready", "failed"] } }, select: { id: true } });
  for (const { id } of old)
    if (!used.has(id)) {
      removeAsset(id);
      await prisma.mediaAsset.delete({ where: { id } });
    }
}
