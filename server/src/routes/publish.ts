import type { FastifyInstance } from "fastify";
import { need } from "../auth.ts";
import { audit, prisma } from "../db.ts";

export default async function publishRoutes(app: FastifyInstance) {
  app.get("/api/publish", { preHandler: need("viewer") }, async () => {
    const recent = await prisma.publish.findMany({ include: { requestedBy: { select: { name: true } } }, orderBy: { id: "desc" }, take: 15 });
    const live = await prisma.publish.findFirst({ where: { status: "live" }, orderBy: { id: "desc" } });
    const changed = await prisma.product.findMany({
      where: { updatedAt: { gt: live?.finishedAt ?? new Date(0) } },
      select: { slug: true, data: true, updatedAt: true },
      orderBy: { updatedAt: "desc" },
    });
    return {
      liveSince: live?.finishedAt ?? null,
      recent: recent.map((p) => ({ ...p, log: p.status === "failed" ? p.log : null })),
      changed: changed.map((c) => ({ slug: c.slug, name: (c.data as { name?: string }).name, updatedAt: c.updatedAt })),
    };
  });

  app.post("/api/publish", { preHandler: need("editor") }, async (req, reply) => {
    const busy = await prisma.publish.findFirst({ where: { status: { in: ["queued", "building"] } } });
    if (busy) return reply.code(409).send({ error: "A publish is already under way.", id: busy.id });
    const p = await prisma.publish.create({ data: { reason: "Published from the dashboard", requestedById: req.user!.id } });
    await audit(req.user!.id, "site.publish", String(p.id));
    return reply.code(202).send({ id: p.id });
  });
}
