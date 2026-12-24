// Sessions, roles and the request guards.
// The cookie holds a random token; the database keeps only its SHA-256, so a database leak
// does not hand out logins. Admins must use two-factor codes; everyone else may.
import type { FastifyReply, FastifyRequest } from "fastify";
import { config } from "./config.ts";
import { prisma } from "./db.ts";
import { sha256, token, type Bytes } from "./lib/crypto.ts";

import type { Role } from "./generated/prisma/enums.ts";
export type { Role };
const RANK: Record<Role, number> = { viewer: 1, editor: 2, admin: 3 };

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  mustChangePassword: boolean;
  totpEnabled: boolean;
  mfaPassed: boolean;
  sessionId: Bytes;
};

declare module "fastify" {
  interface FastifyRequest {
    user: SessionUser | null;
  }
}

export const COOKIE = config.secureCookies ? "__Host-gaap_admin" : "gaap_admin";
const IDLE_MS = 8 * 60 * 60 * 1000; // signed out after 8 hours without activity
const MAX_MS = 7 * 24 * 60 * 60 * 1000; // and after 7 days whatever happens

function cookie(value: string, maxAgeSec: number) {
  return [`${COOKIE}=${value}`, "Path=/", "HttpOnly", "SameSite=Strict", `Max-Age=${maxAgeSec}`, ...(config.secureCookies ? ["Secure"] : [])].join("; ");
}

export async function startSession(reply: FastifyReply, userId: string, mfaPassed: boolean, userAgent: string | undefined) {
  const t = token();
  await prisma.session.create({
    data: { id: sha256(t), userId, mfaPassed, expiresAt: new Date(Date.now() + MAX_MS), userAgent: (userAgent ?? "").slice(0, 200) },
  });
  reply.header("set-cookie", cookie(t, MAX_MS / 1000));
}

export async function endSession(req: FastifyRequest, reply: FastifyReply) {
  if (req.user) await prisma.session.deleteMany({ where: { id: req.user.sessionId } });
  reply.header("set-cookie", cookie("", 0));
}

function readCookie(req: FastifyRequest) {
  const raw = req.headers.cookie ?? "";
  for (const part of raw.split(/;\s*/)) {
    const eq = part.indexOf("=");
    if (eq > 0 && part.slice(0, eq) === COOKIE) return part.slice(eq + 1);
  }
  return null;
}

/** onRequest hook: attaches the signed-in user, if any. */
export async function loadUser(req: FastifyRequest) {
  req.user = null;
  const t = readCookie(req);
  if (!t || t.length > 100) return;
  const id = sha256(t);
  const s = await prisma.session.findUnique({ where: { id }, include: { user: true } });
  if (!s || s.expiresAt <= new Date() || s.user.disabled) return;
  if (Date.now() - s.lastSeenAt.getTime() > IDLE_MS) {
    await prisma.session.deleteMany({ where: { id } });
    return;
  }
  if (Date.now() - s.lastSeenAt.getTime() > 60_000) await prisma.session.update({ where: { id }, data: { lastSeenAt: new Date() } });
  const u = s.user;
  req.user = {
    id: u.id, email: u.email, name: u.name, role: u.role,
    mustChangePassword: u.mustChangePassword, totpEnabled: u.totpEnabled, mfaPassed: s.mfaPassed, sessionId: id,
  };
}

/**
 * Mutating requests must come from the admin app itself: same origin and a custom header
 * (which a form on another site cannot send). With SameSite=Strict cookies this closes CSRF.
 */
export function sameOrigin(req: FastifyRequest) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return true;
  // The public visit counter: browsers send it with sendBeacon, which cannot add headers. It changes nothing.
  if (req.url === "/api/collect") return true;
  // The site's quote and contact forms. JSON only (a cross-site page cannot send it without CORS,
  // which this API never allows), checked for same-origin and rate-limited in the route itself.
  if (req.url === "/api/requests" && req.method === "POST") return true;
  // Render agents sign each request with a bearer token, which a browser never adds by itself.
  if (req.url.startsWith("/api/agent/") && req.headers.authorization?.startsWith("Bearer ")) return true;
  if (req.headers["x-gaap-admin"] !== "1") return false;
  const origin = req.headers.origin;
  if (!origin) return true; // same-origin fetches from older browsers omit it; the custom header still holds
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}

/** True when the session is fully signed in: password, and the two-factor step where required. */
export function fullySignedIn(u: SessionUser | null): u is SessionUser {
  if (!u) return false;
  if (u.totpEnabled && !u.mfaPassed) return false;
  return true;
}

/**
 * Route guard. Admins without two-factor set up, and anyone with a temporary password, can only
 * reach the account routes until they fix that (`setup: true` marks those routes).
 */
export function need(role: Role, opts: { setup?: boolean } = {}) {
  return async (req: FastifyRequest, reply: FastifyReply) => {
    const u = req.user;
    if (!fullySignedIn(u)) return reply.code(401).send({ error: "Sign in first." });
    if (RANK[u.role] < RANK[role]) return reply.code(403).send({ error: "Your role does not allow this." });
    if (!opts.setup && (u.mustChangePassword || (u.role === "admin" && !u.totpEnabled)))
      return reply.code(403).send({ error: "Finish setting up your account first.", setup: true });
  };
}
