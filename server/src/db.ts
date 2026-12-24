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
    if ((await tx.product.count()) > 0) return;
    const { products } = JSON.parse(fs.readFileSync(config.seedFile, "utf8")) as { products: { slug: string }[] };
    await tx.product.createMany({ data: products.map((p, i) => ({ slug: p.slug, position: i, data: json(p) })) });
    console.log(`catalogue seeded with ${products.length} products`);
  });
}

export async function audit(userId: string | null, action: string, target: string | null, detail?: unknown) {
  await prisma.auditEntry.create({ data: { userId, action, target, detail: detail === undefined ? Prisma.DbNull : json(detail) } });
}
