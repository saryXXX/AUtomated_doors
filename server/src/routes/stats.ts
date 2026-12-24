import { randomBytes } from "node:crypto";
import type { FastifyInstance, FastifyRequest } from "fastify";
import type {} from "@fastify/rate-limit";
import { isbot } from "isbot";
import { fullySignedIn, need } from "../auth.ts";
import { Prisma, prisma } from "../db.ts";
import type { EventKind, Device } from "../generated/prisma/enums.ts";
import { sha256 } from "../lib/crypto.ts";
import { locate } from "../lib/geo.ts";
import type { Product } from "../catalogue.ts";

export const TZ = "Africa/Tunis";
const KINDS = new Set(["view", "quote", "cart", "spin"]);

// ---------------------------------------------------------------------------------------------
// Counting. No cookie, no stored IP: a per-day salted hash tells repeat visits apart within a day.

let catalogue = new Map<string, string>(); // slug -> category
let loadedAt = 0;
export async function categoryOf(slug: string) {
  if (Date.now() - loadedAt > 60_000) {
    const rows = await prisma.product.findMany({ select: { slug: true, data: true } });
    catalogue = new Map(rows.map((r) => [r.slug, (r.data as unknown as Product).category]));
    loadedAt = Date.now();
  }
  return catalogue.get(slug) ?? null;
}

let salt: { day: string; value: Uint8Array } | null = null;
async function todaysSalt() {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
  if (salt?.day === day) return salt.value;
  // Every API copy must use the same salt for the day: the first one creates it, the others read it.
  const row = await prisma.dailySalt.upsert({ where: { day: new Date(day) }, create: { day: new Date(day), salt: new Uint8Array(randomBytes(32)) }, update: {} });
  salt = { day, value: row.salt };
  return row.salt;
}

export function device(width: unknown): Device | null {
  const w = Number(width);
  if (!Number.isFinite(w) || w <= 0) return null;
  return w < 640 ? "phone" : w < 1024 ? "tablet" : "desktop";
}

function refHost(ref: unknown, host: string | undefined) {
  if (typeof ref !== "string" || !ref) return null;
  try {
    const h = new URL(ref).hostname.replace(/^www\./, "");
    return h && h !== (host ?? "").split(":")[0].replace(/^www\./, "") ? h.slice(0, 100) : null;
  } catch {
    return null;
  }
}

/** Product and category from the page address; nothing is taken on trust from the browser. */
async function pageFacts(rawPath: string) {
  const url = new URL(rawPath, "http://x");
  const m = url.pathname.match(/^\/products\/([a-z0-9-]+)\/?$/);
  if (m) {
    const category = await categoryOf(m[1]);
    return category ? { path: `/products/${m[1]}/`, product: m[1], category } : { path: url.pathname, product: null, category: null };
  }
  const cat = url.pathname.replace(/\/?$/, "/") === "/products/" ? url.searchParams.get("category") : null;
  return { path: url.pathname.replace(/\/?$/, "/").slice(0, 200), product: null, category: cat && /^[a-z-]{2,30}$/.test(cat) ? cat : null };
}

/** Today's code for this browser: the same address and browser give the same code until midnight (Tunis). */
export async function visitorCode(req: FastifyRequest) {
  return sha256(Buffer.concat([await todaysSalt(), Buffer.from(`${req.ip}|${req.headers["user-agent"] ?? ""}`)])).slice(0, 16);
}

export async function record(req: FastifyRequest, body: Record<string, unknown>) {
  const ua = req.headers["user-agent"] ?? "";
  if (!ua || isbot(ua)) return "bot";
  if (fullySignedIn(req.user)) return "staff"; // the team's own visits are not counted
  const kind = String(body.k ?? "view");
  if (!KINDS.has(kind) || typeof body.p !== "string" || !body.p.startsWith("/") || body.p.length > 300) return "invalid";
  const facts = await pageFacts(body.p);
  // A quote, cart or spin event can name its product directly (e.g. the quote form).
  if (kind !== "view" && typeof body.s === "string" && !facts.product) {
    const c = await categoryOf(body.s);
    if (c) Object.assign(facts, { product: body.s, category: c });
  }
  const place = locate(req.ip);
  const visitor = await visitorCode(req);
  await prisma.event.create({
    data: {
      kind: kind as EventKind, path: facts.path, product: facts.product, category: facts.category,
      referrer: kind === "view" ? refHost(body.r, req.headers.host) : null,
      country: place.country, region: place.region, city: place.city?.slice(0, 80) ?? null, device: device(body.w), visitor,
    },
  });
  return "ok";
}

// ---------------------------------------------------------------------------------------------
// Reading. All days are Tunisian days.

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export function range(q: { from?: string; to?: string }) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
  const to = q.to && DAY.test(q.to) ? q.to : today;
  const from = q.from && DAY.test(q.from) ? q.from : new Date(Date.parse(to) - 29 * 86400_000).toISOString().slice(0, 10);
  const days = Math.max(1, Math.round((Date.parse(to) - Date.parse(from)) / 86400_000) + 1);
  if (days > 800) throw new Error("range too long");
  const prevTo = new Date(Date.parse(from) - 86400_000).toISOString().slice(0, 10);
  const prevFrom = new Date(Date.parse(prevTo) - (days - 1) * 86400_000).toISOString().slice(0, 10);
  return { from, to, days, prevFrom, prevTo };
}

/** Events between two Tunisian dates, inclusive. */
const within = (from: string, to: string) =>
  Prisma.sql`ts >= (${from}::date)::timestamp at time zone ${TZ} and ts < ((${to}::date + 1)::timestamp at time zone ${TZ})`;
export const q = <T = Record<string, unknown>>(query: Prisma.Sql) => prisma.$queryRaw<T[]>(query);
/** Requests created between two Tunisian dates, inclusive. */
const created = (from: string, to: string) =>
  Prisma.sql`created_at >= (${from}::date)::timestamp at time zone ${TZ} and created_at < ((${to}::date + 1)::timestamp at time zone ${TZ})`;

async function requestTotals(from: string, to: string) {
  const [t] = await q<{ requests: number; quotes: number; contacts: number; replied: number; won: number; lost: number; spam: number; medianReplyHours: number | null }>(Prisma.sql`
    select count(*) filter (where status <> 'spam')::int as requests,
           count(*) filter (where kind = 'quote' and status <> 'spam')::int as quotes,
           count(*) filter (where kind = 'contact' and status <> 'spam')::int as contacts,
           count(*) filter (where first_reply_at is not null and status <> 'spam')::int as replied,
           count(*) filter (where status = 'won')::int as won,
           count(*) filter (where status = 'lost')::int as lost,
           count(*) filter (where status = 'spam')::int as spam,
           (percentile_cont(0.5) within group (order by extract(epoch from first_reply_at - created_at) / 3600)
              filter (where first_reply_at is not null and status <> 'spam'))::float8 as "medianReplyHours"
    from requests where ${created(from, to)}`);
  return t;
}

async function totals(from: string, to: string) {
  const [t] = await q<{ views: number; visitors: number; quotes: number; carts: number; spins: number; productViews: number }>(Prisma.sql`
    select count(*) filter (where kind = 'view')::int as views,
           count(distinct visitor)::int as visitors,
           count(*) filter (where kind = 'quote')::int as quotes,
           count(*) filter (where kind = 'cart')::int as carts,
           count(*) filter (where kind = 'spin')::int as spins,
           count(*) filter (where kind = 'view' and product is not null)::int as "productViews"
    from events where ${within(from, to)}`);
  return t;
}

export default async function statsRoutes(app: FastifyInstance) {
  // sendBeacon posts text/plain; accept it, small, and parse it as JSON.
  app.addContentTypeParser("text/plain", { parseAs: "string", bodyLimit: 2048 }, (_req, body, done) => {
    try {
      done(null, JSON.parse(body as string));
    } catch {
      done(null, {});
    }
  });

  app.post<{ Body: Record<string, unknown> }>("/api/collect", {
    bodyLimit: 2048,
    config: { rateLimit: { max: 120, timeWindow: "1 minute" } },
  }, async (req, reply) => {
    // Only from the site's own pages.
    const site = req.headers["sec-fetch-site"];
    if (site && site !== "same-origin") return reply.code(204).send();
    await record(req, req.body ?? {}).catch((e) => req.log.warn({ err: e }, "collect failed"));
    return reply.code(204).send();
  });

  app.get<{ Querystring: { from?: string; to?: string } }>("/api/stats", { preHandler: need("viewer") }, async (req, reply) => {
    let r: ReturnType<typeof range>;
    try {
      r = range(req.query);
    } catch {
      return reply.code(400).send({ error: "Choose a range of at most 800 days." });
    }
    const w = within(r.from, r.to);
    const [now, before, daily, products, categories, countries, regions, cities, referrers, devices, pages] = await Promise.all([
      totals(r.from, r.to),
      totals(r.prevFrom, r.prevTo),
      q(Prisma.sql`select to_char(d, 'YYYY-MM-DD') as day, coalesce(e.views, 0)::int as views, coalesce(e.visitors, 0)::int as visitors
          from generate_series(${r.from}::date, ${r.to}::date, '1 day') d
          left join (select (ts at time zone ${TZ})::date as day, count(*) filter (where kind = 'view') as views, count(distinct visitor) as visitors
                     from events where ${w} group by 1) e on e.day = d
          order by d`),
      q(Prisma.sql`select product, category,
                 count(*) filter (where kind = 'view')::int as views,
                 count(distinct visitor) filter (where kind = 'view')::int as visitors,
                 count(*) filter (where kind = 'spin')::int as spins,
                 count(*) filter (where kind = 'cart')::int as carts,
                 count(*) filter (where kind = 'quote')::int as quotes
          from events where ${w} and product is not null group by 1, 2 order by views desc, quotes desc limit 50`),
      q(Prisma.sql`select category, count(*) filter (where kind = 'view')::int as views, count(distinct visitor)::int as visitors,
                 count(*) filter (where kind = 'quote')::int as quotes
          from events where ${w} and category is not null group by 1 order by views desc`),
      q(Prisma.sql`select coalesce(country, '??') as country, count(distinct visitor)::int as visitors, count(*) filter (where kind = 'view')::int as views
          from events where ${w} group by 1 order by visitors desc`),
      q(Prisma.sql`select region, count(distinct visitor)::int as visitors, count(*) filter (where kind = 'view')::int as views
          from events where ${w} and country = 'TN' and region is not null group by 1 order by visitors desc`),
      q(Prisma.sql`select city, country, count(distinct visitor)::int as visitors
          from events where ${w} and city is not null group by 1, 2 order by visitors desc limit 15`),
      q(Prisma.sql`select referrer, count(distinct visitor)::int as visitors
          from events where ${w} and referrer is not null group by 1 order by visitors desc limit 10`),
      q(Prisma.sql`select coalesce(device::text, 'unknown') as device, count(distinct visitor)::int as visitors
          from events where ${w} group by 1 order by visitors desc`),
      q(Prisma.sql`select path, count(*)::int as views, count(distinct visitor)::int as visitors
          from events where ${w} and kind = 'view' group by 1 order by views desc limit 15`),
    ]);
    return { range: r, totals: now, previous: before, daily, products, categories, countries, regions, cities, referrers, devices, pages };
  });

  // Quote and contact requests: counts only, no personal data, so viewers may see them too. Spam is left out.
  app.get<{ Querystring: { from?: string; to?: string } }>("/api/stats/requests", { preHandler: need("viewer") }, async (req, reply) => {
    let r: ReturnType<typeof range>;
    try {
      r = range(req.query);
    } catch {
      return reply.code(400).send({ error: "Choose a range of at most 800 days." });
    }
    const w = created(r.from, r.to);
    const [now, before, daily, statuses, products, categories, places] = await Promise.all([
      requestTotals(r.from, r.to),
      requestTotals(r.prevFrom, r.prevTo),
      q(Prisma.sql`select to_char(d, 'YYYY-MM-DD') as day, coalesce(x.quotes, 0)::int as quotes, coalesce(x.contacts, 0)::int as contacts
          from generate_series(${r.from}::date, ${r.to}::date, '1 day') d
          left join (select (created_at at time zone ${TZ})::date as day,
                            count(*) filter (where kind = 'quote')::int as quotes, count(*) filter (where kind = 'contact')::int as contacts
                     from requests where ${w} and status <> 'spam' group by 1) x on x.day = d
          order by d`),
      q(Prisma.sql`select status::text as status, count(*)::int as requests from requests where ${w} and status <> 'spam' group by 1`),
      // Quote requests per product, beside the people who opened that product's page: how often a look turns into a request.
      q(Prisma.sql`with rq as (select p as product, count(*)::int as requests from requests, unnest(products) p
                               where ${w} and kind = 'quote' and status <> 'spam' group by 1),
                        pv as (select product, count(distinct visitor)::int as visitors from events
                               where ${within(r.from, r.to)} and kind = 'view' and product is not null group by 1)
          select rq.product, rq.requests, coalesce(pv.visitors, 0)::int as visitors
          from rq left join pv using (product) order by rq.requests desc, rq.product limit 20`),
      q(Prisma.sql`select coalesce(category, 'not-sure') as category, count(*)::int as requests from requests
          where ${w} and kind = 'quote' and status <> 'spam' group by 1 order by requests desc`),
      q(Prisma.sql`select coalesce(country, '??') as country, region, count(*)::int as requests from requests
          where ${w} and status <> 'spam' group by 1, 2 order by requests desc limit 30`),
    ]);
    const names = new Map((await prisma.product.findMany({ select: { slug: true, data: true } })).map((p) => [p.slug, (p.data as unknown as Product).name]));
    return {
      range: r, totals: now, previous: before, daily, statuses, categories, places,
      products: (products as { product: string; requests: number; visitors: number }[]).map((p) => ({ ...p, name: names.get(p.product) ?? p.product })),
    };
  });

  // Raw rows for a spreadsheet. The visitor hash stays out.
  app.get<{ Querystring: { from?: string; to?: string } }>("/api/stats/export.csv", { preHandler: need("viewer") }, async (req, reply) => {
    const r = range(req.query);
    const rows = await q(Prisma.sql`select to_char(ts at time zone ${TZ}, 'YYYY-MM-DD HH24:MI') as time, kind::text, path, product, category, referrer, country, region, city, device::text
                           from events where ${within(r.from, r.to)} order by ts limit 200000`);
    const cell = (v: unknown) => {
      const s = v === null || v === undefined ? "" : String(v);
      // Quote, and neutralise spreadsheet formulas.
      return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
    };
    const head = ["time", "kind", "path", "product", "category", "referrer", "country", "region", "city", "device"];
    const body = [head.join(","), ...rows.map((row) => head.map((h) => cell(row[h])).join(","))].join("\r\n");
    reply.header("content-type", "text/csv; charset=utf-8").header("content-disposition", `attachment; filename="gaap-visits-${r.from}-to-${r.to}.csv"`);
    return body;
  });
}
