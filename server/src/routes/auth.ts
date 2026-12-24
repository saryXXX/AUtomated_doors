import type { FastifyInstance, FastifyRequest } from "fastify";
import type {} from "@fastify/rate-limit"; // adds config.rateLimit
import QRCode from "qrcode";
import { endSession, need, startSession } from "../auth.ts";
import { audit, prisma } from "../db.ts";
import { open, seal } from "../lib/crypto.ts";
import { checkPassword, dummyHash, hashPassword, passwordProblem } from "../lib/passwords.ts";
import { base32, matchStep, newSecret, otpauthUrl } from "../lib/totp.ts";

const LOCK_AFTER = 5;
const LOCK_MINUTES = 15;

const me = (u: NonNullable<FastifyRequest["user"]>) => ({
  id: u.id, email: u.email, name: u.name, role: u.role,
  totpEnabled: u.totpEnabled,
  needsCode: u.totpEnabled && !u.mfaPassed,
  setup: { password: u.mustChangePassword, totp: u.role === "admin" && !u.totpEnabled },
});

const str = (max: number) => ({ type: "string", maxLength: max });
const body = (props: Record<string, object>) => ({ body: { type: "object", required: Object.keys(props), properties: props } });

export default async function authRoutes(app: FastifyInstance) {
  const limited = { config: { rateLimit: { max: 10, timeWindow: "1 minute" } } };

  app.get("/api/auth/me", async (req, reply) => (req.user ? me(req.user) : reply.code(401).send({ error: "Not signed in." })));

  app.post<{ Body: { email: string; password: string } }>("/api/auth/login", { ...limited, schema: body({ email: str(200), password: str(200) }) }, async (req, reply) => {
    const email = req.body.email.trim().toLowerCase();
    const u = await prisma.user.findUnique({ where: { email } });
    const generic = { error: "Wrong email or password." };
    if (!u) {
      await checkPassword(await dummyHash, req.body.password); // same timing as a real account
      return reply.code(401).send(generic);
    }
    if (u.lockedUntil && u.lockedUntil > new Date())
      return reply.code(429).send({ error: `Too many attempts. Try again after ${u.lockedUntil.toISOString().slice(11, 16)} UTC.` });
    if (!(await checkPassword(u.passwordHash, req.body.password)) || u.disabled) {
      const fails = u.failedLogins + 1;
      await prisma.user.update({
        where: { id: u.id },
        data: { failedLogins: fails % LOCK_AFTER, lockedUntil: fails >= LOCK_AFTER ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null },
      });
      await audit(u.id, "login.failed", email);
      return reply.code(401).send(generic);
    }
    await prisma.user.update({ where: { id: u.id }, data: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() } });
    await startSession(reply, u.id, !u.totpEnabled, req.headers["user-agent"]);
    await audit(u.id, "login", email);
    return { needsCode: u.totpEnabled };
  });

  // Second step: the six-digit code. Five wrong codes end the half-open session.
  const codeTries = new Map<string, number>();
  app.post<{ Body: { code: string } }>("/api/auth/code", { ...limited, schema: body({ code: str(10) }) }, async (req, reply) => {
    const s = req.user;
    if (!s || !s.totpEnabled) return reply.code(401).send({ error: "Sign in first." });
    if (s.mfaPassed) return me(s);
    const u = await prisma.user.findUniqueOrThrow({ where: { id: s.id } });
    const step = u.totpSecret ? matchStep(open(u.totpSecret), req.body.code.replace(/\s/g, "")) : null;
    if (step === null || step <= u.totpLastStep) {
      const key = Buffer.from(s.sessionId).toString("hex");
      const n = (codeTries.get(key) ?? 0) + 1;
      codeTries.set(key, n);
      await audit(u.id, "code.failed", u.email);
      if (n >= 5) {
        codeTries.delete(key);
        await endSession(req, reply);
        return reply.code(401).send({ error: "Too many wrong codes. Sign in again." });
      }
      return reply.code(401).send({ error: "That code is not right. Use the current code from your app." });
    }
    // A fresh session after the second factor, so the half-signed-in token cannot be reused.
    await prisma.$transaction([
      prisma.user.update({ where: { id: u.id }, data: { totpLastStep: step } }),
      prisma.session.deleteMany({ where: { id: s.sessionId } }),
    ]);
    await startSession(reply, u.id, true, req.headers["user-agent"]);
    return { ok: true };
  });

  app.post("/api/auth/logout", async (req, reply) => {
    await endSession(req, reply);
    return { ok: true };
  });

  app.post<{ Body: { current: string; next: string } }>("/api/auth/password", {
    ...limited, preHandler: need("viewer", { setup: true }), schema: body({ current: str(200), next: str(200) }),
  }, async (req, reply) => {
    const u = req.user!;
    const row = await prisma.user.findUniqueOrThrow({ where: { id: u.id } });
    if (!(await checkPassword(row.passwordHash, req.body.current))) return reply.code(400).send({ errors: { current: "This is not your current password." } });
    const problem = passwordProblem(req.body.next, u.email);
    if (problem) return reply.code(400).send({ errors: { next: problem } });
    if (req.body.next === req.body.current) return reply.code(400).send({ errors: { next: "Choose a new password." } });
    await prisma.$transaction([
      prisma.user.update({ where: { id: u.id }, data: { passwordHash: await hashPassword(req.body.next), mustChangePassword: false } }),
      // Every other session of this account ends.
      prisma.session.deleteMany({ where: { userId: u.id, NOT: { id: u.sessionId } } }),
    ]);
    await audit(u.id, "password.changed", u.email);
    return { ok: true };
  });

  // Two-factor setup: start (new secret, not yet active), then confirm with a code from the app.
  app.post("/api/auth/totp/start", { preHandler: need("viewer", { setup: true }) }, async (req) => {
    const u = req.user!;
    if (u.totpEnabled) return { enabled: true };
    const secret = newSecret();
    await prisma.user.update({ where: { id: u.id }, data: { totpSecret: seal(secret) } });
    return {
      secret: base32(secret).match(/.{1,4}/g)!.join(" "),
      qr: await QRCode.toString(otpauthUrl(secret, u.email), { type: "svg", margin: 1, errorCorrectionLevel: "M" }),
    };
  });

  app.post<{ Body: { code: string } }>("/api/auth/totp/confirm", {
    ...limited, preHandler: need("viewer", { setup: true }), schema: body({ code: str(10) }),
  }, async (req, reply) => {
    const u = req.user!;
    const row = await prisma.user.findUniqueOrThrow({ where: { id: u.id } });
    const step = row.totpSecret ? matchStep(open(row.totpSecret), req.body.code.replace(/\s/g, "")) : null;
    if (step === null) return reply.code(400).send({ errors: { code: "That code is not right. Check the time on your phone and try the current code." } });
    await prisma.$transaction([
      prisma.user.update({ where: { id: u.id }, data: { totpEnabled: true, totpLastStep: step } }),
      prisma.session.update({ where: { id: u.sessionId }, data: { mfaPassed: true } }),
      prisma.session.deleteMany({ where: { userId: u.id, NOT: { id: u.sessionId } } }),
    ]);
    await audit(u.id, "totp.enabled", u.email);
    return { ok: true };
  });

  // Editors and viewers may turn two-factor off with their password. Admins cannot: it is required for them.
  app.post<{ Body: { password: string } }>("/api/auth/totp/disable", {
    ...limited, preHandler: need("viewer"), schema: body({ password: str(200) }),
  }, async (req, reply) => {
    const u = req.user!;
    if (u.role === "admin") return reply.code(400).send({ error: "Two-factor sign-in is required for admins." });
    const row = await prisma.user.findUniqueOrThrow({ where: { id: u.id } });
    if (!(await checkPassword(row.passwordHash, req.body.password))) return reply.code(400).send({ errors: { password: "Wrong password." } });
    await prisma.user.update({ where: { id: u.id }, data: { totpEnabled: false, totpSecret: null } });
    await audit(u.id, "totp.disabled", u.email);
    return { ok: true };
  });
}
