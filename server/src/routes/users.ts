import type { FastifyInstance } from "fastify";
import { need, type Role } from "../auth.ts";
import { audit, prisma } from "../db.ts";
import { hashPassword, temporaryPassword } from "../lib/passwords.ts";

const ROLES = ["admin", "editor", "viewer"];
const idParam = { params: { type: "object", properties: { id: { type: "string", format: "uuid" } } } };

export async function createUser(email: string, name: string, role: Role) {
  const temp = temporaryPassword();
  const u = await prisma.user.create({ data: { email: email.trim().toLowerCase(), name: name.trim(), role, passwordHash: await hashPassword(temp) } });
  return { id: u.id, temporaryPassword: temp };
}

/** At least one admin who can sign in must always remain. */
const isLastAdmin = async (id: string) => (await prisma.user.count({ where: { role: "admin", disabled: false, NOT: { id } } })) === 0;

export default async function userRoutes(app: FastifyInstance) {
  const admin = { preHandler: need("admin") };

  app.get("/api/users", admin, async () =>
    prisma.user.findMany({
      select: { id: true, email: true, name: true, role: true, disabled: true, totpEnabled: true, mustChangePassword: true, createdAt: true, lastLoginAt: true },
      orderBy: [{ disabled: "asc" }, { role: "asc" }, { name: "asc" }],
    }));

  app.post<{ Body: { email: string; name: string; role: Role } }>("/api/users", {
    ...admin,
    schema: { body: { type: "object", required: ["email", "name", "role"], properties: {
      email: { type: "string", maxLength: 200, pattern: "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$" }, name: { type: "string", minLength: 2, maxLength: 80 }, role: { enum: ROLES } } } },
  }, async (req, reply) => {
    if (await prisma.user.findUnique({ where: { email: req.body.email.trim().toLowerCase() } }))
      return reply.code(409).send({ errors: { email: "An account with this email already exists." } });
    const r = await createUser(req.body.email, req.body.name, req.body.role);
    await audit(req.user!.id, "user.created", req.body.email, { role: req.body.role });
    return r; // the temporary password is shown once; the person changes it at first sign-in
  });

  app.patch<{ Params: { id: string }; Body: { name?: string; role?: Role; disabled?: boolean } }>("/api/users/:id", {
    ...admin,
    schema: { ...idParam, body: { type: "object", properties: { name: { type: "string", minLength: 2, maxLength: 80 }, role: { enum: ROLES }, disabled: { type: "boolean" } } } },
  }, async (req, reply) => {
    const { id } = req.params;
    const u = await prisma.user.findUnique({ where: { id } });
    if (!u) return reply.code(404).send({ error: "No such account." });
    if (id === req.user!.id && (req.body.disabled || (req.body.role && req.body.role !== "admin")))
      return reply.code(400).send({ error: "You cannot lock yourself out. Ask another admin." });
    const demoting = u.role === "admin" && ((req.body.role && req.body.role !== "admin") || req.body.disabled === true);
    if (demoting && (await isLastAdmin(id))) return reply.code(400).send({ error: "This is the last admin. Make someone else admin first." });
    await prisma.$transaction([
      prisma.user.update({ where: { id }, data: { name: req.body.name, role: req.body.role, disabled: req.body.disabled } }),
      ...(req.body.disabled || req.body.role ? [prisma.session.deleteMany({ where: { userId: id } })] : []),
    ]);
    await audit(req.user!.id, "user.changed", u.email, req.body);
    return { ok: true };
  });

  app.post<{ Params: { id: string } }>("/api/users/:id/reset-password", { ...admin, schema: idParam }, async (req, reply) => {
    const temp = temporaryPassword();
    const r = await prisma.user.updateMany({
      where: { id: req.params.id },
      data: { passwordHash: await hashPassword(temp), mustChangePassword: true, failedLogins: 0, lockedUntil: null },
    });
    if (!r.count) return reply.code(404).send({ error: "No such account." });
    await prisma.session.deleteMany({ where: { userId: req.params.id } });
    await audit(req.user!.id, "user.password-reset", req.params.id);
    return { temporaryPassword: temp };
  });

  app.post<{ Params: { id: string } }>("/api/users/:id/reset-2fa", { ...admin, schema: idParam }, async (req, reply) => {
    const r = await prisma.user.updateMany({ where: { id: req.params.id }, data: { totpEnabled: false, totpSecret: null } });
    if (!r.count) return reply.code(404).send({ error: "No such account." });
    await prisma.session.deleteMany({ where: { userId: req.params.id } });
    await audit(req.user!.id, "user.2fa-reset", req.params.id);
    return { ok: true };
  });

  app.get<{ Querystring: { before?: string } }>("/api/audit", admin, async (req) =>
    prisma.auditEntry.findMany({
      where: req.query.before ? { id: { lt: Number(req.query.before) } } : {},
      include: { user: { select: { name: true, email: true } } },
      orderBy: { id: "desc" },
      take: 100,
    }));
}
