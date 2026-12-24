import fs from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, Prisma } from "./generated/prisma/client.ts";
import { config } from "./config.ts";

export { Prisma };

export const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: config.databaseUrl, max: 10 }),
  log: config.production ? ["warn", "error"] : ["warn", "error"],
});

export const json = (v: unknown) => v as Prisma.InputJsonValue;

/** Fills a new database with the catalogue from the repository. The API and the publisher both call it
 *  on start; the lock makes the second one wait and then find the products already there. */
export async function seedCatalogue() {
  if (!fs.existsSync(config.seedFile)) return;
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`select 1 from pg_advisory_xact_lock(4242003)`;
    if ((await tx.product.count()) > 0) return void (await addFrench(tx));
    const { products } = JSON.parse(fs.readFileSync(config.seedFile, "utf8")) as { products: { slug: string }[] };
    await tx.product.createMany({ data: products.map((p, i) => ({ slug: p.slug, position: i, data: json(p) })) });
    console.log(`catalogue seeded with ${products.length} products`);
  });
}

type Text = { slug: string; name: string; summary: string; description: string; nameFr?: string; summaryFr?: string; descriptionFr?: string;
  specs: { label: string; value: string; labelFr?: string; valueFr?: string }[] };

/**
 * A database seeded before the site had French gets the French drafted in the repository's
 * catalogue, once: only for products with no French yet whose English text is still exactly the
 * seed's (a product someone has rewritten keeps what it has; its editor adds the French).
 */
async function addFrench(tx: Prisma.TransactionClient) {
  const seed = new Map((JSON.parse(fs.readFileSync(config.seedFile, "utf8")).products as Text[]).map((p) => [p.slug, p]));
  for (const row of await tx.product.findMany({ select: { slug: true, data: true } })) {
    const p = row.data as unknown as Text;
    const s = seed.get(p.slug);
    if (!s?.nameFr || p.nameFr || p.summaryFr || p.descriptionFr) continue;
    if (p.name !== s.name || p.summary !== s.summary || p.description !== s.description) continue;
    const specs = p.specs.map((x) => {
      const from = s.specs.find((y) => y.label === x.label && y.value === x.value);
      return from?.labelFr && !x.labelFr ? { ...x, labelFr: from.labelFr, ...(from.valueFr && { valueFr: from.valueFr }) } : x;
    });
    await tx.product.update({ where: { slug: p.slug }, data: { data: json({ ...p, nameFr: s.nameFr, summaryFr: s.summaryFr, descriptionFr: s.descriptionFr, specs }) } });
    await tx.auditEntry.create({ data: { userId: null, action: "product.french-added", target: p.slug, detail: json({ from: "catalogue draft" }) } });
    console.log(`French added to ${p.slug} from the catalogue draft`);
  }
}

export async function audit(userId: string | null, action: string, target: string | null, detail?: unknown) {
  await prisma.auditEntry.create({ data: { userId, action, target, detail: detail === undefined ? Prisma.DbNull : json(detail) } });
}
