// Quote and contact requests: references, and the emails that go with them.
import { randomInt } from "node:crypto";
import { config } from "./config.ts";
import { prisma } from "./db.ts";
import { oneLine, type Mail } from "./lib/mail.ts";

// No 0/O, 1/I/L: a reference is read out on the phone.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const newRef = () => `GAAP-${Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")}`;

export type Item = { slug: string; name: string; qty: number };
type Req = {
  id: string; ref: string; kind: "quote" | "contact"; locale: string; name: string; company: string | null; email: string;
  phone: string | null; location: string | null; category: string | null; requirements: string | null; message: string | null; items: unknown;
};

const site = () => config.siteUrl.replace(/\/?$/, "/");
const quoted = (s: string | null, max = 1500) => (s ? s.slice(0, max).split(/\r?\n/).map((l) => `> ${l}`).join("\n") : "");

/** The team's reply to the visitor, in the visitor's language. */
export function replyMail(r: Req, body: string, author: string): Mail {
  const fr = r.locale === "fr";
  const subject = r.kind === "quote"
    ? fr ? `Votre demande de devis ${r.ref}` : `Your quote request ${r.ref}`
    : fr ? `Votre message à GAAP (${r.ref})` : `Your message to GAAP (${r.ref})`;
  const original = quoted(r.requirements || r.message);
  const text = [
    body.trim(),
    "",
    author,
    "GAAP Portes Automatiques",
    site(),
    "",
    `${fr ? "Référence de votre demande" : "Your request reference"}: ${r.ref}`,
    ...(original ? ["", fr ? "Votre demande :" : "Your request:", original] : []),
  ].join("\n");
  return { to: r.email, subject, text };
}

/** The alert to GAAP's mailbox. Replying to it writes to the visitor directly. */
export function notifyMail(r: Req): Mail {
  const items = (r.items as Item[]).map((i) => `${i.qty} x ${i.name}`).join(", ");
  const line = (label: string, v: string | null) => (v ? [`${label}: ${v}`] : []);
  const text = [
    `New ${r.kind === "quote" ? "quote request" : "message"} ${r.ref}`,
    "",
    ...line("Name", r.name),
    ...line("Company", r.company),
    ...line("Email", r.email),
    ...line("Phone", r.phone),
    ...line("Location", r.location),
    ...line("Category", r.category),
    ...line("Products", items || null),
    ...(r.requirements ? ["", "Requirements:", r.requirements] : []),
    ...(r.message ? ["", "Message:", r.message] : []),
    "",
    `Open it in the dashboard: ${site()}admin/requests/${r.id}`,
    "Replying to this email writes to the customer directly, but the reply is then not kept in the dashboard.",
  ].join("\n");
  const who = oneLine(r.company ? `${r.name}, ${r.company}` : r.name, 80);
  return { to: config.notifyTo, subject: `${r.kind === "quote" ? "Quote request" : "Message"} ${r.ref}: ${who}`, text, replyTo: r.email };
}

/** Runs a mail job: a reply (its event holds the text) or the alert for a new request. */
export async function runMailJob(payload: { event?: number; notify?: string }) {
  const { sendMail } = await import("./lib/mail.ts");
  if (payload.event) {
    const ev = await prisma.requestEvent.findUniqueOrThrow({ where: { id: payload.event }, include: { request: true, author: { select: { name: true } } } });
    await sendMail(replyMail(ev.request, ev.body ?? "", ev.author?.name ?? "GAAP"));
    await prisma.requestEvent.update({ where: { id: ev.id }, data: { mail: "sent", mailError: null } });
  } else if (payload.notify) {
    if (!config.notifyTo) return;
    const r = await prisma.request.findUniqueOrThrow({ where: { id: payload.notify } });
    await sendMail(notifyMail(r));
  }
}

/** A mail job gave up: the dashboard shows the reply as not sent. */
export async function mailJobFailed(payload: { event?: number }, error: string) {
  if (payload.event) await prisma.requestEvent.update({ where: { id: payload.event }, data: { mail: "failed", mailError: error.slice(0, 500) } });
}
