import fs from "node:fs";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import type {} from "@fastify/multipart"; // adds req.parts()
import type {} from "@fastify/rate-limit"; // adds config.rateLimit
import { need } from "../auth.ts";
import { audit, prisma } from "../db.ts";
import { enqueue, usedAssets } from "../jobs.ts";
import { originalsDir, removeAsset, sniff } from "../media.ts";

const MAX_FILE = 30 * 1024 * 1024;

export default async function mediaRoutes(app: FastifyInstance) {
  /**
   * POST /api/media/photo   one image
   * POST /api/media/spin    8 to 120 images, in the order they were taken
   * Field "product" (optional) names the product. Files are checked by content, not by name.
   */
  app.post<{ Params: { kind: "photo" | "spin" } }>("/api/media/:kind", {
    preHandler: need("editor"),
    config: { rateLimit: { max: 30, timeWindow: "1 minute" } },
    schema: { params: { type: "object", properties: { kind: { enum: ["photo", "spin"] } } } },
  }, async (req, reply) => {
    const kind = req.params.kind;
    const id = randomUUID();
    const dir = originalsDir(id);
    fs.mkdirSync(dir, { recursive: true });
    let n = 0;
    let product: string | null = null;
    const fail = (status: number, error: string) => {
      fs.rmSync(dir, { recursive: true, force: true });
      return reply.code(status).send({ error });
    };
    try {
      for await (const part of req.parts({ limits: { fileSize: MAX_FILE, files: kind === "spin" ? 120 : 1, fields: 4 } })) {
        if (part.type === "field") {
          if (part.fieldname === "product" && typeof part.value === "string") product = part.value.slice(0, 80);
          continue;
        }
        const file = path.join(dir, String(n++).padStart(3, "0"));
        await pipeline(part.file, fs.createWriteStream(file));
        if (part.file.truncated) return fail(413, `${part.filename} is larger than 30 MB.`);
        if (!(await sniff(file))) return fail(415, `${part.filename} is not a photo this site can use (JPEG, PNG, WebP, AVIF or TIFF, at least 400 x 300).`);
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      return fail(/limit/i.test(msg) ? 413 : 400, /files limit/i.test(msg) ? "Too many photos: at most 120." : "The upload did not complete. Try again.");
    }
    if (n === 0) return fail(400, "No photo received.");
    if (kind === "spin" && n < 8) return fail(400, "A turntable needs at least 8 photos, ideally 36 to 72.");
    if (product && !(await prisma.product.findUnique({ where: { slug: product } }))) product = null;
    await prisma.mediaAsset.create({ data: { id, kind, productSlug: product, meta: { files: n, progress: 0 }, createdById: req.user!.id } });
    await enqueue(kind, id);
    await audit(req.user!.id, `media.uploaded`, id, { kind, files: n, product });
    return reply.code(202).send({ id, status: "queued" });
  });

  app.get<{ Params: { id: string } }>("/api/media/:id", {
    preHandler: need("editor"),
    schema: { params: { type: "object", properties: { id: { type: "string", format: "uuid" } } } },
  }, async (req, reply) => {
    return (await prisma.mediaAsset.findUnique({ where: { id: req.params.id } })) ?? reply.code(404).send({ error: "No such upload." });
  });

  app.delete<{ Params: { id: string } }>("/api/media/:id", {
    preHandler: need("editor"),
    schema: { params: { type: "object", properties: { id: { type: "string", format: "uuid" } } } },
  }, async (req, reply) => {
    const id = req.params.id;
    if ((await usedAssets()).has(id)) return reply.code(409).send({ error: "A product still uses this. Remove it from the product and save first." });
    removeAsset(id);
    await prisma.mediaAsset.deleteMany({ where: { id } });
    await audit(req.user!.id, "media.deleted", id);
    return { ok: true };
  });
}
