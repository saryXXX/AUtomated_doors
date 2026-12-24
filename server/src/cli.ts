// Account tasks from a terminal on the server, e.g. the very first admin:
//   node src/cli.ts create-user you@example.tn "Your Name" admin
//   node src/cli.ts reset-password you@example.tn
//   node src/cli.ts reset-2fa you@example.tn
import { audit, prisma } from "./db.ts";
import { createUser } from "./routes/users.ts";
import { hashPassword, temporaryPassword } from "./lib/passwords.ts";

const [cmd, email, ...rest] = process.argv.slice(2);
const usage = () => {
  console.error("usage: create-user <email> <name> <admin|editor|viewer> | reset-password <email> | reset-2fa <email>");
  process.exit(2);
};
if (!cmd || !email) usage();
const who = email.trim().toLowerCase();

if (cmd === "create-user") {
  const role = rest.at(-1) as "admin" | "editor" | "viewer";
  const name = rest.slice(0, -1).join(" ");
  if (!["admin", "editor", "viewer"].includes(role) || name.length < 2) usage();
  const r = await createUser(who, name, role);
  await audit(null, "user.created", who, { role, by: "cli" });
  console.log(`Created ${role} ${who}.\nTemporary password (shown once): ${r.temporaryPassword}\nSign in at /admin/ and choose a new password.`);
} else if (cmd === "reset-password") {
  const temp = temporaryPassword();
  const r = await prisma.user.updateMany({
    where: { email: who },
    data: { passwordHash: await hashPassword(temp), mustChangePassword: true, failedLogins: 0, lockedUntil: null, disabled: false },
  });
  if (!r.count) console.error("No such account.");
  else {
    await prisma.session.deleteMany({ where: { user: { email: who } } });
    await audit(null, "user.password-reset", who, { by: "cli" });
    console.log(`Temporary password for ${who} (shown once): ${temp}`);
  }
} else if (cmd === "reset-2fa") {
  const r = await prisma.user.updateMany({ where: { email: who }, data: { totpEnabled: false, totpSecret: null } });
  console.log(r.count ? `Two-factor sign-in reset for ${who}. They set it up again at next sign-in.` : "No such account.");
  if (r.count) await audit(null, "user.2fa-reset", who, { by: "cli" });
} else usage();
await prisma.$disconnect();
