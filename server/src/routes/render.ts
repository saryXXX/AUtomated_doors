// Blender renders, done by a render agent on a PC with a graphics card (render/agent.mjs).
// The dashboard queues jobs; the agent claims one, renders it, and hands in the files here.
import fs from "node:fs";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { randomUUID } from "node:crypto";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type {} from "@fastify/multipart";
import type {} from "@fastify/rate-limit";
import sharp from "sharp";
import { need } from "../auth.ts";
import { audit, json, prisma } from "../db.ts";
import { sha256, token } from "../lib/crypto.ts";
import { publicDir } from "../media.ts";
import type { Product, Video } from "../catalogue.ts";

declare module "fastify" {
  interface FastifyRequest {
    agent?: { id: string; name: string };
  }
}

const STALE_MS = 10 * 60_000; // an agent that stops reporting for 10 minutes loses the job

/** Bearer token of a render agent. Browsers never send these on their own, so no CSRF concern. */
async function agentAuth(req: FastifyRequest, reply: FastifyReply) {
  const m = /^Bearer ([A-Za-z0-9_-]{20,100})$/.exec(req.headers.authorization ?? "");
  const a = m ? await prisma.renderAgent.findUnique({ where: { tokenHash: sha256(m[1]) } }) : null;
  if (!a || a.disabled) return reply.code(401).send({ error: "Unknown or disabled render agent." });
  req.agent = { id: a.id, name: a.name };
  if (!a.lastSeenAt || Date.now() - a.lastSeenAt.getTime() > 30_000) await prisma.renderAgent.update({ where: { id: a.id }, data: { lastSeenAt: new Date() } });
}

/** Video files are checked by their first bytes: MP4 has "ftyp" at offset 4, WebM starts with the EBML id. */
function videoKind(file: string) {
  const fd = fs.openSync(file, "r");
  const b = Buffer.alloc(12);
  fs.readSync(fd, b, 0, 12, 0);
  fs.closeSync(fd);
  if (b.subarray(4, 8).toString("latin1") === "ftyp") return "mp4";
  if (b.readUInt32BE(0) === 0x1a45dfa3) return "webm";
  return null;
}

async function requeueStale() {
  await prisma.renderJob.updateMany({
    where: { status: "rendering", heartbeatAt: { lt: new Date(Date.now() - STALE_MS) }, attempts: { lt: 3 } },
    data: { status: "queued", agentId: null, progress: 0 },
  });
  await prisma.renderJob.updateMany({
    where: { status: "rendering", heartbeatAt: { lt: new Date(Date.now() - STALE_MS) } },
    data: { status: "failed", error: "The render agent stopped responding three times." },
  });
}

export default async function renderRoutes(app: FastifyInstance) {
  // ------------------------------------------------------------------ agents (admins)
  app.get("/api/render-agents", { preHandler: need("admin") }, async () =>
    prisma.renderAgent.findMany({ select: { id: true, name: true, disabled: true, createdAt: true, lastSeenAt: true, info: true }, orderBy: { createdAt: "desc" } }));

  app.post<{ Body: { name: string } }>("/api/render-agents", {
    preHandler: need("admin"),
    schema: { body: { type: "object", required: ["name"], properties: { name: { type: "string", minLength: 2, maxLength: 60 } } } },
  }, async (req) => {
    const t = token(32);
    const a = await prisma.renderAgent.create({ data: { name: req.body.name.trim(), tokenHash: sha256(t), createdById: req.user!.id } });
    await audit(req.user!.id, "agent.created", a.name);
    return { id: a.id, token: t }; // shown once
  });

  app.patch<{ Params: { id: string }; Body: { disabled: boolean } }>("/api/render-agents/:id", {
    preHandler: need("admin"),
    schema: { body: { type: "object", required: ["disabled"], properties: { disabled: { type: "boolean" } } } },
  }, async (req, reply) => {
    const r = await prisma.renderAgent.updateMany({ where: { id: req.params.id }, data: { disabled: req.body.disabled } });
    if (!r.count) return reply.code(404).send({ error: "No such agent." });
    await audit(req.user!.id, req.body.disabled ? "agent.disabled" : "agent.enabled", req.params.id);
    return { ok: true };
  });

  // ------------------------------------------------------------------ jobs (editors)
  app.get<{ Querystring: { product?: string } }>("/api/renders", { preHandler: need("editor") }, async (req) => {
    await requeueStale();
    const online = await prisma.renderAgent.count({ where: { disabled: false, lastSeenAt: { gt: new Date(Date.now() - 60_000) } } });
    const jobs = await prisma.renderJob.findMany({
      where: req.query.product ? { productSlug: req.query.product } : {},
      include: { agent: { select: { name: true } }, createdBy: { select: { name: true } } },
      orderBy: { id: "desc" },
      take: 30,
    });
    return { agentsOnline: online, jobs };
  });

  /** kind spin: the product's 3D door. kind clip: one of its photos, by asset id. */
  app.post<{ Body: { kind: "spin" | "clip"; product: string; photo?: string } }>("/api/renders", {
    preHandler: need("editor"),
    schema: { body: { type: "object", required: ["kind", "product"], properties: {
      kind: { enum: ["spin", "clip"] }, product: { type: "string", maxLength: 80 }, photo: { type: "string", format: "uuid" } } } },
  }, async (req, reply) => {
    const row = await prisma.product.findUnique({ where: { slug: req.body.product } });
    if (!row) return reply.code(404).send({ error: "No such product." });
    const p = row.data as unknown as Product;
    let input: object;
    if (req.body.kind === "spin") {
      if (!p.door) return reply.code(400).send({ error: "Set up the 3D door first (type, size, finish, glass) and save." });
      input = { door: p.door, name: p.name };
    } else {
      const photo = p.photos?.find((x) => x.asset === req.body.photo);
      if (!photo) return reply.code(400).send({ error: "Save the photo to the product first." });
      const largest = photo.srcSet.split(", ").at(-1)!.split(" ")[0];
      input = { photo: { asset: photo.asset, src: largest, width: photo.width, height: photo.height }, focal: photo.focal, motion: photo.motion };
    }
    const busy = await prisma.renderJob.findFirst({ where: { productSlug: row.slug, kind: req.body.kind, status: { in: ["queued", "rendering"] }, ...(req.body.kind === "clip" && { input: { path: ["photo", "asset"], equals: req.body.photo } }) } });
    if (busy) return reply.code(409).send({ error: "This render is already queued.", id: busy.id });
    const job = await prisma.renderJob.create({ data: { kind: req.body.kind, productSlug: row.slug, input: json(input), createdById: req.user!.id } });
    await audit(req.user!.id, "render.queued", row.slug, { kind: req.body.kind, id: job.id });
    return reply.code(202).send({ id: job.id });
  });

  app.post<{ Params: { id: string } }>("/api/renders/:id/cancel", { preHandler: need("editor") }, async (req, reply) => {
    const r = await prisma.renderJob.updateMany({ where: { id: Number(req.params.id), status: { in: ["queued", "rendering"] } }, data: { status: "cancelled", finishedAt: new Date() } });
    if (!r.count) return reply.code(409).send({ error: "This render is not running." });
    await audit(req.user!.id, "render.cancelled", req.params.id);
    return { ok: true };
  });

  // ------------------------------------------------------------------ the agent's side
  const agent = { preHandler: agentAuth, config: { rateLimit: { max: 120, timeWindow: "1 minute" } } };

  app.post<{ Body: { info?: object } }>("/api/agent/hello", agent, async (req) => {
    await prisma.renderAgent.update({ where: { id: req.agent!.id }, data: { lastSeenAt: new Date(), info: json(req.body?.info ?? {}) } });
    return { name: req.agent!.name };
  });

  app.post("/api/agent/claim", agent, async (req, reply) => {
    await requeueStale();
    const [job] = await prisma.$queryRaw<{ id: number }[]>`
      update render_jobs set status = 'rendering', agent_id = ${req.agent!.id}::uuid, claimed_at = now(), heartbeat_at = now(), attempts = attempts + 1, progress = 0
      where id = (select id from render_jobs where status = 'queued' order by id for update skip locked limit 1)
      returning id`;
    if (!job) return reply.code(204).send();
    return prisma.renderJob.findUniqueOrThrow({ where: { id: job.id }, select: { id: true, kind: true, input: true, productSlug: true } });
  });

  /** Progress and heartbeat. Answers `cancel: true` when an editor cancelled the job. */
  app.post<{ Params: { id: string }; Body: { progress: number } }>("/api/agent/jobs/:id/progress", agent, async (req, reply) => {
    const id = Number(req.params.id);
    const job = await prisma.renderJob.findFirst({ where: { id, agentId: req.agent!.id } });
    if (!job) return reply.code(404).send({ error: "Not your job." });
    if (job.status !== "rendering") return { cancel: true };
    await prisma.renderJob.update({ where: { id }, data: { progress: Math.max(0, Math.min(99, Math.round(Number(req.body?.progress) || 0))), heartbeatAt: new Date() } });
    return { cancel: false };
  });

  /** The photo a clip job works from (the largest web copy). Only the agent holding the job may fetch it. */
  app.get<{ Params: { id: string } }>("/api/agent/jobs/:id/input", agent, async (req, reply) => {
    const job = await prisma.renderJob.findFirst({ where: { id: Number(req.params.id), agentId: req.agent!.id, status: "rendering", kind: "clip" } });
    if (!job) return reply.code(404).send({ error: "Not your clip job." });
    const { asset, src } = (job.input as { photo: { asset: string; src: string } }).photo;
    const name = path.basename(src);
    if (!/^\d{2,5}\.webp$/.test(name)) return reply.code(400).send({ error: "Unexpected photo path." });
    const file = path.join(publicDir(asset), name);
    if (!fs.existsSync(file)) return reply.code(410).send({ error: "The photo file is gone." });
    return reply.type("image/webp").send(fs.createReadStream(file));
  });

  app.post<{ Params: { id: string }; Body: { error: string } }>("/api/agent/jobs/:id/fail", agent, async (req) => {
    await prisma.renderJob.updateMany({
      where: { id: Number(req.params.id), agentId: req.agent!.id, status: "rendering" },
      data: { status: "failed", error: String(req.body?.error ?? "Render failed").slice(0, 2000), finishedAt: new Date() },
    });
    return { ok: true };
  });

  /**
   * The finished render, as multipart files. Each file part is named by its form field (the path):
   *   spin: d/000.webp... and m/000.webp... (drag frames), film.mp4, film.webm, poster.webp
   *   clip: clip.mp4, clip.webm, poster.webp
   * Field "meta" (JSON): { seconds, width, height }.
   */
  app.post<{ Params: { id: string } }>("/api/agent/jobs/:id/result", { ...agent, bodyLimit: 600 * 1024 * 1024 }, async (req, reply) => {
    const id = Number(req.params.id);
    const job = await prisma.renderJob.findFirst({ where: { id, agentId: req.agent!.id, status: "rendering" } });
    if (!job) return reply.code(409).send({ error: "This job is not yours or no longer running." });
    const asset = randomUUID();
    const dir = publicDir(asset);
    const fail = async (msg: string) => {
      fs.rmSync(dir, { recursive: true, force: true });
      await prisma.renderJob.update({ where: { id }, data: { status: "failed", error: msg, finishedAt: new Date() } });
      return reply.code(400).send({ error: msg });
    };
    const names = new Set<string>();
    let meta: { seconds?: number; width?: number; height?: number } = {};
    const NAME = job.kind === "spin" ? /^(?:[dm]\/\d{3}\.webp|film\.(?:mp4|webm)|poster\.webp)$/ : /^(?:clip\.(?:mp4|webm)|poster\.webp)$/;
    try {
      for await (const part of req.parts({ limits: { fileSize: 200 * 1024 * 1024, files: 300 } })) {
        if (part.type === "field") {
          if (part.fieldname === "meta" && typeof part.value === "string") meta = JSON.parse(part.value);
          continue;
        }
        // Busboy drops folders from file names, so the agent names each part by its field: "d/000.webp".
        const name = part.fieldname;
        if (!NAME.test(name) || names.has(name)) {
          part.file.resume();
          return fail(`Unexpected file ${name}.`);
        }
        const file = path.join(dir, name);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        await pipeline(part.file, fs.createWriteStream(file));
        if (part.file.truncated) return fail(`${name} is too large.`);
        const ok = name.endsWith(".webp") ? (await sharp(file).metadata().catch(() => null))?.format === "webp" : videoKind(file) === path.extname(name).slice(1);
        if (!ok) return fail(`${name} is not a valid ${path.extname(name).slice(1)} file.`);
        names.add(name);
      }
    } catch (e) {
      return fail(`The upload did not complete: ${e instanceof Error ? e.message : e}`);
    }
    const base = job.kind === "spin" ? "film" : "clip";
    for (const need of [`${base}.mp4`, `${base}.webm`, "poster.webp"]) if (!names.has(need)) return fail(`Missing ${need}.`);
    const seconds = Number(meta.seconds), width = Number(meta.width), height = Number(meta.height);
    if (!(seconds > 0 && seconds < 120 && width > 0 && height > 0)) return fail("Missing or wrong meta (seconds, width, height).");
    const at = (f: string) => `media/u/${asset}/${f}`;
    const video: Video = { asset, mp4: at(`${base}.mp4`), webm: at(`${base}.webm`), poster: at("poster.webp"), width, height, seconds };

    // Attach to the product. It goes live with the next publish.
    const row = job.productSlug ? await prisma.product.findUnique({ where: { slug: job.productSlug } }) : null;
    if (!row) return fail("The product was deleted while rendering.");
    const p = row.data as unknown as Product;
    const output: Record<string, unknown> = { video };
    if (job.kind === "spin") {
      const frames = [...names].filter((n) => n.startsWith("d/")).length;
      const phone = [...names].filter((n) => n.startsWith("m/")).length;
      if (frames < 24 || phone !== frames) return fail("The drag frames are incomplete.");
      await sharp(path.join(dir, "d", "000.webp")).extract({ left: 0, top: 0, width: 8, height: 1120 }).resize(4, 560, { fit: "fill" }).webp({ quality: 80 }).toFile(path.join(dir, "edge.webp"));
      p.spin = { asset, dir: `media/u/${asset}`, count: frames, edge: at("edge.webp") };
      p.film = video;
      output.spin = p.spin;
    } else {
      const photoAsset = (job.input as { photo: { asset: string } }).photo.asset;
      const photo = p.photos?.find((x) => x.asset === photoAsset);
      if (!photo) return fail("The photo was removed from the product while rendering.");
      photo.clip = video;
    }
    await prisma.$transaction([
      prisma.mediaAsset.create({ data: { id: asset, kind: job.kind === "spin" ? "film" : "clip", status: "ready", productSlug: row.slug, meta: json(output), createdById: job.createdById } }),
      prisma.product.update({ where: { slug: row.slug }, data: { data: json(p), updatedAt: new Date() } }),
      prisma.renderJob.update({ where: { id }, data: { status: "done", progress: 100, output: json(output), finishedAt: new Date() } }),
    ]);
    await audit(null, "render.done", row.slug, { kind: job.kind, id, agent: req.agent!.name });
    return { ok: true, asset };
  });
}
