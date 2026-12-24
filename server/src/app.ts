import fs from "node:fs";
import path from "node:path";
import Fastify from "fastify";
import multipart from "@fastify/multipart";
import rateLimit from "@fastify/rate-limit";
import fastifyStatic from "@fastify/static";
import { config } from "./config.ts";
import { loadUser, sameOrigin } from "./auth.ts";
import authRoutes from "./routes/auth.ts";
import userRoutes from "./routes/users.ts";
import productRoutes from "./routes/products.ts";
import mediaRoutes from "./routes/media.ts";
import publishRoutes from "./routes/publish.ts";
import statsRoutes from "./routes/stats.ts";
import renderRoutes from "./routes/render.ts";
import requestRoutes from "./routes/requests.ts";
import { prisma } from "./db.ts";
import { frenchMessages } from "./lib/say.ts";

const ADMIN_CSP = [
  "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:",
  "font-src 'self'", "connect-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
].join("; ");

export async function buildApp() {
  const app = Fastify({
    logger: { level: process.env.LOG_LEVEL ?? "info", redact: ["req.headers.cookie", "req.headers.authorization"] },
    trustProxy: config.trustProxy,
    bodyLimit: 64 * 1024,
    disableRequestLogging: config.production,
  });

  await app.register(rateLimit, { global: true, max: 300, timeWindow: "1 minute" });
  await app.register(multipart);

  app.decorateRequest("user", null);
  app.addHook("onRequest", async (req, reply) => {
    if (!req.url.startsWith("/api/")) return;
    if (!sameOrigin(req)) return reply.code(403).send({ error: "Blocked: not sent from the admin app." });
    await loadUser(req);
  });
  // Messages in the asker's language: the dashboard says x-gaap-lang, the site's forms say locale.
  // Works on a copy, so no cached object is ever changed.
  app.addHook("preSerialization", async (req, _reply, payload) => {
    const fr = req.headers["x-gaap-lang"] === "fr" || (req.body as { locale?: unknown } | undefined)?.locale === "fr";
    if (!fr || !payload || typeof payload !== "object") return payload;
    const copy = JSON.parse(JSON.stringify(payload));
    frenchMessages(copy);
    return copy;
  });
  app.addHook("onSend", async (req, reply) => {
    reply.header("x-content-type-options", "nosniff").header("referrer-policy", "same-origin").header("x-robots-tag", "noindex, nofollow");
    if (req.url.startsWith("/api/")) reply.header("cache-control", "no-store");
    else reply.header("content-security-policy", ADMIN_CSP).header("x-frame-options", "DENY").header("cross-origin-opener-policy", "same-origin");
  });

  app.get("/healthz", async () => "ok");
  app.get("/readyz", async (_req, reply) => {
    try {
      await prisma.$queryRaw`select 1`;
      return "ready";
    } catch {
      return reply.code(503).send("database unavailable");
    }
  });

  await app.register(authRoutes);
  await app.register(userRoutes);
  await app.register(productRoutes);
  await app.register(mediaRoutes);
  await app.register(publishRoutes);
  await app.register(statsRoutes);
  await app.register(renderRoutes);
  await app.register(requestRoutes);

  // Uploaded and rendered media, so the dashboard can preview it before it is published.
  // In production the web server answers /media/u/ from the same volume before it reaches here.
  fs.mkdirSync(path.join(config.mediaDir, "public"), { recursive: true });
  await app.register(fastifyStatic, {
    root: path.join(config.mediaDir, "public"),
    prefix: "/media/u/",
    decorateReply: false,
    index: false,
    setHeaders: (res) => res.header("cache-control", "public, max-age=3600"),
  });

  // The admin app: hashed assets cached long, everything else is the app shell.
  if (fs.existsSync(path.join(config.adminDir, "index.html"))) {
    await app.register(fastifyStatic, {
      root: config.adminDir,
      prefix: "/admin/",
      index: false,
      wildcard: false,
      setHeaders: (res, file) => res.header("cache-control", file.includes(`${path.sep}assets${path.sep}`) ? "public, max-age=31536000, immutable" : "no-cache"),
    });
    const shell = () => fs.readFileSync(path.join(config.adminDir, "index.html"));
    app.get("/admin", (_req, reply) => reply.redirect("/admin/", 308));
    app.get("/admin/*", (req, reply) => {
      const rel = (req.params as { "*": string })["*"];
      if (rel.startsWith("assets/")) return reply.code(404).send("Not found");
      if (rel && /\.[a-z0-9]+$/i.test(rel) && fs.existsSync(path.join(config.adminDir, rel))) return reply.sendFile(rel);
      reply.header("cache-control", "no-cache").type("text/html").send(shell());
    });
  }

  app.setNotFoundHandler((req, reply) => reply.code(404).send(req.url.startsWith("/api/") ? { error: "Not found." } : "Not found"));
  app.setErrorHandler((err: { statusCode?: number; validation?: unknown; message: string }, req, reply) => {
    if (err.validation) return reply.code(400).send({ error: "Some fields are not valid.", detail: err.message });
    if (err.statusCode && err.statusCode < 500) return reply.code(err.statusCode).send({ error: err.message });
    req.log.error(err);
    reply.code(500).send({ error: "Something went wrong on the server. It has been logged." });
  });
  return app;
}
