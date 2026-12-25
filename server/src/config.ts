// Settings come from the environment only. Secrets are never logged.
import path from "node:path";

const env = process.env;

function need(name: string, fallback?: string): string {
  const v = env[name] ?? fallback;
  if (v === undefined || v === "") throw new Error(`Missing setting ${name}`);
  return v;
}

const root = path.resolve(import.meta.dirname, "..");

export const config = {
  port: Number(env.PORT ?? 8787),
  databaseUrl: need("DATABASE_URL", "postgres://gaap:gaap@localhost:5432/gaap"),
  /** 32 bytes as 64 hex characters. Encrypts two-factor secrets at rest. */
  appKey: need("APP_KEY", env.NODE_ENV === "production" ? undefined : "0".repeat(64)),
  /** Where uploads live: public/ is served at /media/u/, originals/ is kept private. */
  mediaDir: path.resolve(env.MEDIA_DIR ?? path.join(root, "..", ".data", "media")),
  /** The site source the publisher builds, and where releases go. */
  siteSource: path.resolve(env.SITE_SOURCE ?? path.join(root, "..")),
  siteDir: path.resolve(env.SITE_DIR ?? path.join(root, "..", ".data", "site")),
  siteUrl: env.SITE_URL ?? "http://localhost:8080/",
  /** The built admin app. */
  adminDir: path.resolve(env.ADMIN_DIR ?? path.join(root, "..", "dist-admin")),
  geoDb: env.GEO_DB ?? path.join(root, "geo", "dbip-city-lite.mmdb"),
  asnDb: env.ASN_DB ?? path.join(root, "geo", "dbip-asn-lite.mmdb"),
  /** The code version this process runs, set by the image build. */
  codeVersion: env.CODE_VERSION ?? "dev",
  /** Addresses allowed to set X-Forwarded-For: the ingress controller's network. */
  trustProxy: env.TRUST_PROXY ?? "127.0.0.1,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16",
  /** Cookies get the Secure flag, except on plain-http local development. */
  secureCookies: env.NODE_ENV === "production" || env.SECURE_COOKIES === "1",
  /** Raw visit rows older than this are deleted. */
  keepEventsDays: Number(env.KEEP_EVENTS_DAYS ?? 760),
  /** Visitor addresses are cleared after this many days (the privacy notice on the site says 90). */
  keepIpDays: Number(env.KEEP_IP_DAYS ?? 90),
  /** Outgoing email (replies to requests, new-request alerts), e.g. smtps://user:password@mail.example.tn:465.
   *  Empty: requests still arrive in the dashboard, replies are marked by hand. */
  smtpUrl: env.SMTP_URL ?? "",
  /** The sender, e.g. "GAAP <devis@example.tn>". Replies to it reach GAAP's mailbox. */
  mailFrom: env.MAIL_FROM ?? "",
  /** Where new requests are announced, e.g. the sales mailbox. Empty: no alert email. */
  notifyTo: env.NOTIFY_TO ?? "",
  seedFile: path.resolve(env.SEED_FILE ?? path.join(root, "..", "content", "catalogue.json")),
  production: env.NODE_ENV === "production",
};

if (!/^[0-9a-f]{64}$/i.test(config.appKey)) throw new Error("APP_KEY must be 64 hex characters (32 bytes)");
