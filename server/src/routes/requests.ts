// Quote and contact requests. The site sends them here; editors and admins read and answer them
// in the dashboard. Viewers never see them: they hold names, emails and phone numbers.
import type { FastifyInstance } from "fastify";
import type {} from "@fastify/rate-limit";
import { need } from "../auth.ts";
import { audit, json, Prisma, prisma } from "../db.ts";
import { enqueueMail } from "../jobs.ts";
import { isLocal, locate } from "../lib/geo.ts";
import { mailReady } from "../lib/mail.ts";
import { newRef, type Item } from "../requests.ts";
import type { Product } from "../catalogue.ts";
import type { RequestStatus } from "../generated/prisma/enums.ts";
import { addressOf, device, record, TZ, visitorCode } from "./stats.ts";

const STATUSES = ["new", "in_progress", "replied", "won", "lost", "spam"] as const;
const CLOSED = new Set<RequestStatus>(["won", "lost", "spam"]);
const SLUG = "^[a-z0-9-]{1,80}$";
const EMAIL = "^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$";
const PAGE = 30;
const idParam = { params: { type: "object", properties: { id: { type: "string", format: "uuid" } }, required: ["id"] } };
const text = (max: number) => ({ type: "string", maxLength: max });
const clean = (s: string | undefined) => {
  const v = (s ?? "").replace(/\r\n/g, "\n").trim();
  return v ? v : null;
};

type Submit = {
  kind: "quote" | "contact"; locale?: "fr" | "en"; name: string; company?: string; email: string; phone?: string;
  location?: string; category?: string; requirements?: string; message?: string;
  items?: { slug: string; qty: number }[]; product?: string; path?: string; w?: number; website?: string; elapsed?: number;
};

/** A human takes a few seconds to fill the form in; a script posts at once. */
const TOO_FAST_MS = 2500;

export default async function requestRoutes(app: FastifyInstance) {
  const editor = { preHandler: need("editor") };

  // ---- From the site -------------------------------------------------------------------------
  app.post<{ Body: Submit }>("/api/requests", {
    bodyLimit: 32 * 1024,
    config: { rateLimit: { max: 5, timeWindow: "1 hour" } },
    schema: {
      body: {
        type: "object", required: ["kind", "name", "email"], additionalProperties: false,
        properties: {
          kind: { enum: ["quote", "contact"] }, locale: { enum: ["fr", "en"] },
          name: { type: "string", minLength: 1, maxLength: 120 }, company: text(120),
          email: { type: "string", maxLength: 200, pattern: EMAIL }, phone: { type: "string", maxLength: 40, pattern: "^$|^[+\\d][\\d\\s().-]{5,}$" },
          location: text(160), category: { type: "string", maxLength: 40, pattern: "^$|^[a-z-]{2,40}$" },
          requirements: text(4000), message: text(4000),
          items: { type: "array", maxItems: 30, items: { type: "object", required: ["slug", "qty"], additionalProperties: false,
            properties: { slug: { type: "string", pattern: SLUG }, qty: { type: "integer", minimum: 1, maximum: 999 } } } },
          product: { type: "string", maxLength: 80 }, path: text(300), w: { type: "number" },
          website: text(200), elapsed: { type: "number" },
        },
      },
    },
  }, async (req, reply) => {
    // Only the site's own pages. JSON already needs a same-origin request; this states it.
    const site = req.headers["sec-fetch-site"];
    if (site && site !== "same-origin") return reply.code(403).send({ error: "Send the form from the GAAP site." });
    const b = req.body;
    // The hidden field only a bot fills in: answer as if it worked, keep nothing.
    if (b.website) return reply.code(201).send({ ref: newRef() });

    const f = {
      name: clean(b.name), company: clean(b.company), email: b.email.trim().toLowerCase(), phone: clean(b.phone),
      location: clean(b.location), category: clean(b.category), requirements: clean(b.requirements), message: clean(b.message),
    };
    const errors: Record<string, string> = {};
    if (!f.name) errors.name = "Enter your name.";
    if (b.kind === "quote") {
      if (!f.location) errors.location = "Enter the installation location.";
      if (!f.category) errors.category = "Choose a product category.";
      if (!f.requirements) errors.requirements = "Describe the opening or project.";
    } else if (!f.message) errors.message = "Write your message.";
    if (Object.keys(errors).length) return reply.code(400).send({ errors });

    // Products: only real ones, with their names as they are today.
    const catalogue = new Map((await prisma.product.findMany({ select: { slug: true, data: true } })).map((p) => [p.slug, (p.data as unknown as Product).name]));
    const items: Item[] = [];
    for (const i of b.items ?? []) if (catalogue.has(i.slug) && !items.some((x) => x.slug === i.slug)) items.push({ slug: i.slug, name: catalogue.get(i.slug)!, qty: i.qty });
    const products = [...new Set([...items.map((i) => i.slug), ...(b.product && catalogue.has(b.product) ? [b.product] : [])])];

    const place = locate(req.ip);
    const status: RequestStatus = typeof b.elapsed === "number" && b.elapsed < TOO_FAST_MS ? "spam" : "new";
    let created = null;
    for (let attempt = 0; !created && attempt < 5; attempt++) {
      try {
        created = await prisma.request.create({
          data: {
            ref: newRef(), kind: b.kind, status, locale: b.locale ?? "en", ...f, name: f.name!, items: json(items), products,
            sourcePath: b.path?.startsWith("/") ? b.path : null, country: place.country, region: place.region, city: place.city?.slice(0, 80) ?? null,
            device: device(b.w), visitor: new Uint8Array(await visitorCode(req)), ...addressOf(req),
            events: { create: { type: "received", data: json(status === "spam" ? { spam: "sent faster than a person types" } : {}) } },
          },
        });
      } catch (e) {
        if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")) throw e; // a reference already used: draw another
      }
    }
    if (!created) throw new Error("Could not draw a free reference");
    if (status === "new") {
      if (b.kind === "quote") await record(req, { k: "quote", p: b.path ?? "/quote/", s: products[0] }).catch(() => {});
      if (mailReady()) await enqueueMail({ notify: created.id });
    }
    return reply.code(201).send({ ref: created.ref });
  });

  // ---- In the dashboard ----------------------------------------------------------------------
  app.get("/api/requests/count", editor, async () => ({ new: await prisma.request.count({ where: { status: "new" } }) }));

  app.get<{ Querystring: { status?: string; kind?: string; q?: string; page?: string } }>("/api/requests", editor, async (req) => {
    const { status = "open", kind, q } = req.query;
    const page = Math.max(1, Number(req.query.page) || 1);
    const where: Prisma.RequestWhereInput = {
      status: status === "open" ? { in: ["new", "in_progress"] } : status === "all" ? { not: "spam" } : (STATUSES as readonly string[]).includes(status) ? (status as RequestStatus) : undefined,
      kind: kind === "quote" || kind === "contact" ? kind : undefined,
    };
    const term = q?.trim().slice(0, 100);
    if (term) where.OR = ["ref", "name", "company", "email", "phone", "location"].map((k) => ({ [k]: { contains: term, mode: "insensitive" } }));
    const [rows, total, counts] = await Promise.all([
      prisma.request.findMany({
        where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE, take: PAGE,
        select: { id: true, ref: true, kind: true, status: true, name: true, company: true, email: true, location: true, items: true, createdAt: true, firstReplyAt: true, assignee: { select: { id: true, name: true } } },
      }),
      prisma.request.count({ where }),
      prisma.request.groupBy({ by: ["status"], _count: true }),
    ]);
    return { rows, total, page, pages: Math.max(1, Math.ceil(total / PAGE)), counts: Object.fromEntries(counts.map((c) => [c.status, c._count])), mail: mailReady() };
  });

  app.get<{ Params: { id: string } }>("/api/requests/:id", { ...editor, schema: idParam }, async (req, reply) => {
    const r = await prisma.request.findUnique({
      where: { id: req.params.id },
      include: { assignee: { select: { id: true, name: true } }, events: { orderBy: { id: "asc" }, include: { author: { select: { name: true } } } } },
    });
    if (!r) return reply.code(404).send({ error: "This request does not exist, or was deleted." });
    const { visitor, ip, asn, network, ...rest } = r;
    // What this visitor looked at that day before asking (the visit code changes at midnight, so no further back).
    const journey = visitor
      ? await prisma.event.findMany({
          where: { visitor, ts: { gte: new Date(r.createdAt.getTime() - 86400_000), lte: new Date(r.createdAt.getTime() + 600_000) } },
          orderBy: { ts: "asc" }, take: 200, select: { ts: true, kind: true, path: true, product: true },
        })
      : [];
    const [others, staff, products] = await Promise.all([
      prisma.request.findMany({ where: { email: r.email, NOT: { id: r.id } }, orderBy: { createdAt: "desc" }, take: 10, select: { id: true, ref: true, kind: true, status: true, createdAt: true } }),
      prisma.user.findMany({ where: { role: { in: ["admin", "editor"] }, disabled: false }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
      prisma.product.findMany({ select: { slug: true, data: true } }),
    ]);
    const names = Object.fromEntries(products.map((p) => [p.slug, (p.data as unknown as Product).name]));
    // The address and its earlier visits are for admins only.
    const address = ip && req.user?.role === "admin"
      ? { ip, asn, network, local: isLocal(ip), ...(await prisma.$queryRaw<{ days: number; views: number; firstSeen: Date | null }[]>`
          select count(distinct (ts at time zone ${TZ})::date)::int as days, count(*) filter (where kind = 'view')::int as views, min(ts) as "firstSeen"
          from events where ip = ${ip}::inet and ts < ${r.createdAt}`)[0] }
      : null;
    return { ...rest, address, journey, others, staff, names, mail: mailReady() };
  });

  app.patch<{ Params: { id: string }; Body: { status?: RequestStatus; assigneeId?: string | null } }>("/api/requests/:id", {
    ...editor,
    schema: { ...idParam, body: { type: "object", additionalProperties: false, properties: { status: { enum: [...STATUSES] }, assigneeId: { anyOf: [{ type: "string", format: "uuid" }, { type: "null" }] } } } },
  }, async (req, reply) => {
    const r = await prisma.request.findUnique({ where: { id: req.params.id } });
    if (!r) return reply.code(404).send({ error: "This request does not exist, or was deleted." });
    const data: Prisma.RequestUpdateInput = {};
    const events: Prisma.RequestEventCreateManyInput[] = [];
    const by = req.user!.id;
    const { status, assigneeId } = req.body;
    if (status && status !== r.status) {
      data.status = status;
      data.closedAt = CLOSED.has(status) ? new Date() : null;
      events.push({ requestId: r.id, type: "status", authorId: by, data: { from: r.status, to: status } });
    }
    if (assigneeId !== undefined && assigneeId !== r.assigneeId) {
      const who = assigneeId ? await prisma.user.findFirst({ where: { id: assigneeId, role: { in: ["admin", "editor"] }, disabled: false } }) : null;
      if (assigneeId && !who) return reply.code(400).send({ error: "Requests can be given to editors and admins only." });
      data.assignee = who ? { connect: { id: who.id } } : { disconnect: true };
      events.push({ requestId: r.id, type: "assign", authorId: by, data: { to: who?.name ?? null } });
      // Picking up a new request means someone is on it.
      if (who && r.status === "new" && !status) {
        data.status = "in_progress";
        events.push({ requestId: r.id, type: "status", authorId: by, data: { from: "new", to: "in_progress" } });
      }
    }
    if (!events.length) return { ok: true };
    await prisma.$transaction([prisma.request.update({ where: { id: r.id }, data }), prisma.requestEvent.createMany({ data: events })]);
    await audit(by, "request.changed", r.ref, req.body);
    return { ok: true };
  });

  app.post<{ Params: { id: string }; Body: { body: string } }>("/api/requests/:id/notes", {
    ...editor,
    schema: { ...idParam, body: { type: "object", required: ["body"], properties: { body: { type: "string", minLength: 1, maxLength: 4000 } } } },
  }, async (req, reply) => {
    const body = clean(req.body.body);
    if (!body) return reply.code(400).send({ errors: { body: "Write the note." } });
    const r = await prisma.request.findUnique({ where: { id: req.params.id }, select: { id: true } });
    if (!r) return reply.code(404).send({ error: "This request does not exist, or was deleted." });
    await prisma.requestEvent.create({ data: { requestId: r.id, type: "note", authorId: req.user!.id, body } });
    return reply.code(201).send({ ok: true });
  });

  /** The first answer moves a request on, and sets the time it took. */
  const answered = (r: { status: RequestStatus; firstReplyAt: Date | null }): Prisma.RequestUpdateInput => ({
    firstReplyAt: r.firstReplyAt ?? new Date(),
    ...(r.status === "new" || r.status === "in_progress" ? { status: "replied" } : {}),
  });

  app.post<{ Params: { id: string }; Body: { body: string } }>("/api/requests/:id/reply", {
    ...editor,
    schema: { ...idParam, body: { type: "object", required: ["body"], properties: { body: { type: "string", minLength: 1, maxLength: 8000 } } } },
  }, async (req, reply) => {
    if (!mailReady()) return reply.code(409).send({ error: "Sending email is not set up yet. Answer from your own email or by phone, then use Mark as answered." });
    const body = clean(req.body.body);
    if (!body) return reply.code(400).send({ errors: { body: "Write the reply." } });
    const r = await prisma.request.findUnique({ where: { id: req.params.id } });
    if (!r) return reply.code(404).send({ error: "This request does not exist, or was deleted." });
    if (r.status === "spam") return reply.code(400).send({ error: "This request is marked as spam. Change its status before replying." });
    const [ev] = await prisma.$transaction([
      prisma.requestEvent.create({ data: { requestId: r.id, type: "reply", authorId: req.user!.id, body, mail: "queued", data: { channel: "email", to: r.email } } }),
      prisma.request.update({ where: { id: r.id }, data: answered(r) }),
    ]);
    await enqueueMail({ event: ev.id });
    await audit(req.user!.id, "request.replied", r.ref);
    return reply.code(201).send({ ok: true });
  });

  /** Answered outside the dashboard: by phone, in person, or from someone's own email. */
  app.post<{ Params: { id: string }; Body: { channel: "phone" | "email" | "in_person"; body?: string } }>("/api/requests/:id/answered", {
    ...editor,
    schema: { ...idParam, body: { type: "object", required: ["channel"], properties: { channel: { enum: ["phone", "email", "in_person"] }, body: text(4000) } } },
  }, async (req, reply) => {
    const r = await prisma.request.findUnique({ where: { id: req.params.id } });
    if (!r) return reply.code(404).send({ error: "This request does not exist, or was deleted." });
    await prisma.$transaction([
      prisma.requestEvent.create({ data: { requestId: r.id, type: "reply", authorId: req.user!.id, body: clean(req.body.body), data: { channel: req.body.channel } } }),
      prisma.request.update({ where: { id: r.id }, data: answered(r) }),
    ]);
    await audit(req.user!.id, "request.answered", r.ref, { channel: req.body.channel });
    return reply.code(201).send({ ok: true });
  });

  app.post<{ Params: { id: string; event: string } }>("/api/requests/:id/events/:event/resend", {
    ...editor,
    schema: { params: { type: "object", properties: { id: { type: "string", format: "uuid" }, event: { type: "integer" } }, required: ["id", "event"] } },
  }, async (req, reply) => {
    if (!mailReady()) return reply.code(409).send({ error: "Sending email is not set up." });
    const ev = await prisma.requestEvent.findFirst({ where: { id: Number(req.params.event), requestId: req.params.id, type: "reply", mail: "failed" } });
    if (!ev) return reply.code(404).send({ error: "There is no failed email to send again." });
    await prisma.requestEvent.update({ where: { id: ev.id }, data: { mail: "queued", mailError: null } });
    await enqueueMail({ event: ev.id });
    return { ok: true };
  });

  // Someone asked for their data to be erased: admins delete the request and its history.
  app.delete<{ Params: { id: string } }>("/api/requests/:id", { preHandler: need("admin"), schema: idParam }, async (req, reply) => {
    const r = await prisma.request.findUnique({ where: { id: req.params.id }, select: { id: true, ref: true } });
    if (!r) return reply.code(404).send({ error: "This request does not exist, or was deleted." });
    await prisma.request.delete({ where: { id: r.id } });
    await audit(req.user!.id, "request.deleted", r.ref);
    return { ok: true };
  });
}
