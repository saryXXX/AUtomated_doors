-- Returning visitors: the address (kept 90 days, admins only) and its network.
ALTER TABLE "events" ADD COLUMN "ip" INET, ADD COLUMN "asn" INTEGER, ADD COLUMN "network" TEXT;
ALTER TABLE "requests" ADD COLUMN "ip" INET, ADD COLUMN "asn" INTEGER, ADD COLUMN "network" TEXT;
CREATE INDEX "events_ip_ts_idx" ON "events"("ip", "ts");
