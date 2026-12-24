import type { FastifyInstance } from "fastify";
import { need } from "../auth.ts";
import { audit, json, prisma } from "../db.ts";
import { CATEGORIES, DOOR_TYPES, DRAWINGS, FRAME_FINISHES, GLAZING, INDUSTRIES, MOTIONS, validateProduct, type Product } from "../catalogue.ts";

export async function catalogue(): Promise<Product[]> {
  const rows = await prisma.product.findMany({ orderBy: [{ position: "asc" }, { slug: "asc" }] });
  return rows.map((r) => r.data as unknown as Product);
}

export default async function productRoutes(app: FastifyInstance) {
  app.get("/api/products/options", { preHandler: need("viewer") }, async () => ({
    categories: CATEGORIES, drawings: DRAWINGS, industries: INDUSTRIES, motions: MOTIONS,
    door: { types: DOOR_TYPES, finishes: FRAME_FINISHES, glazing: GLAZING },
  }));

  app.get("/api/products", { preHandler: need("viewer") }, async () =>
    prisma.product.findMany({ include: { updatedBy: { select: { name: true } } }, orderBy: [{ position: "asc" }, { slug: "asc" }] }));

  app.get<{ Params: { slug: string } }>("/api/products/:slug", { preHandler: need("viewer") }, async (req, reply) =>
    (await prisma.product.findUnique({ where: { slug: req.params.slug } })) ?? reply.code(404).send({ error: "No such product." }));

  app.post<{ Body: unknown }>("/api/products", { preHandler: need("editor") }, async (req, reply) => {
    const r = validateProduct(req.body);
    if ("errors" in r) return reply.code(400).send({ errors: r.errors });
    if (await prisma.product.findUnique({ where: { slug: r.product.slug } }))
      return reply.code(409).send({ errors: { slug: "A product with this address already exists." } });
    const last = await prisma.product.aggregate({ _max: { position: true } });
    await prisma.product.create({ data: { slug: r.product.slug, position: (last._max.position ?? -1) + 1, data: json(r.product), updatedById: req.user!.id } });
    await audit(req.user!.id, "product.created", r.product.slug);
    return r.product;
  });

  // The slug may change: it is the page address, so the old address stops working after publishing.
  app.put<{ Params: { slug: string }; Body: unknown }>("/api/products/:slug", { preHandler: need("editor") }, async (req, reply) => {
    const r = validateProduct(req.body);
    if ("errors" in r) return reply.code(400).send({ errors: r.errors });
    const p = r.product;
    if (p.slug !== req.params.slug && (await prisma.product.findUnique({ where: { slug: p.slug } })))
      return reply.code(409).send({ errors: { slug: "A product with this address already exists." } });
    const res = await prisma.product.updateMany({ where: { slug: req.params.slug }, data: { slug: p.slug, data: json(p), updatedAt: new Date(), updatedById: req.user!.id } });
    if (!res.count) return reply.code(404).send({ error: "No such product." });
    await audit(req.user!.id, "product.changed", p.slug, p.slug !== req.params.slug ? { renamedFrom: req.params.slug } : undefined);
    return p;
  });

  app.delete<{ Params: { slug: string } }>("/api/products/:slug", { preHandler: need("editor") }, async (req, reply) => {
    if ((await prisma.product.count()) <= 1) return reply.code(400).send({ error: "The catalogue needs at least one product." });
    const res = await prisma.product.deleteMany({ where: { slug: req.params.slug } });
    if (!res.count) return reply.code(404).send({ error: "No such product." });
    await audit(req.user!.id, "product.deleted", req.params.slug);
    return { ok: true };
  });

  app.put<{ Body: { slugs: string[] } }>("/api/products-order", {
    preHandler: need("editor"),
    schema: { body: { type: "object", required: ["slugs"], properties: { slugs: { type: "array", maxItems: 500, items: { type: "string", maxLength: 80 } } } } },
  }, async (req) => {
    const now = new Date();
    await prisma.$transaction(req.body.slugs.map((slug, position) => prisma.product.updateMany({ where: { slug }, data: { position, updatedAt: now, updatedById: req.user!.id } })));
    await audit(req.user!.id, "product.reordered", null);
    return { ok: true };
  });
}
