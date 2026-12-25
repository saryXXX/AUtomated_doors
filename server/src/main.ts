import { config } from "./config.ts";
import { buildApp } from "./app.ts";
import { prisma, seedCatalogue } from "./db.ts";
import { initGeo } from "./lib/geo.ts";
import { cleanOrphans, stopWorker, worker } from "./jobs.ts";
import { forgetOldAddresses } from "./routes/stats.ts";

const days = (n: number) => new Date(Date.now() - n * 86400_000);

/** Hourly upkeep. A transaction-level lock makes sure only one API copy does it at a time. */
async function upkeep() {
  await prisma.$transaction(async (tx) => {
    const [{ got }] = await tx.$queryRaw<{ got: boolean }[]>`select pg_try_advisory_xact_lock(4242002) as got`;
    if (!got) return;
    await tx.session.deleteMany({ where: { OR: [{ expiresAt: { lt: new Date() } }, { lastSeenAt: { lt: new Date(Date.now() - 8 * 3600_000) } }] } });
    await tx.dailySalt.deleteMany({ where: { day: { lt: days(2) } } }); // yesterday's salt goes: visitors can no longer be matched across days
    await tx.event.deleteMany({ where: { ts: { lt: days(config.keepEventsDays) } } });
    await forgetOldAddresses(tx); // addresses go after 90 days; the visits stay, counted by place and network
    await tx.job.deleteMany({ where: { status: { in: ["done", "failed"] }, createdAt: { lt: days(30) } } });
  }, { timeout: 120_000 });
  await cleanOrphans();
}

// Migrations run before the app starts (`prisma migrate deploy`, an init step in Kubernetes).
await seedCatalogue();
await initGeo();
const app = await buildApp();
await app.listen({ port: config.port, host: "0.0.0.0" });
const work = worker();
const timer = setInterval(() => upkeep().catch((e) => app.log.error(e, "upkeep failed")), 60 * 60_000);
upkeep().catch((e) => app.log.error(e, "upkeep failed"));

for (const signal of ["SIGTERM", "SIGINT"] as const)
  process.on(signal, async () => {
    app.log.info(`${signal}: shutting down`);
    clearInterval(timer);
    stopWorker();
    await app.close();
    await work;
    await prisma.$disconnect();
    process.exit(0);
  });
