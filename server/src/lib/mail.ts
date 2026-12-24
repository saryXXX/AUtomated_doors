// Outgoing email through GAAP's own mailbox (SMTP). Sent from the job queue, so a slow or
// unreachable mail server never holds up the dashboard, and failures are retried.
import nodemailer, { type Transporter } from "nodemailer";
import { config } from "../config.ts";

export type Mail = { to: string; subject: string; text: string; replyTo?: string };

export const mailReady = () => Boolean(config.smtpUrl && config.mailFrom);

let transport: Transporter | null = null;

/** One line, no control characters: nothing a visitor typed can add a mail header. */
export const oneLine = (s: string, max = 120) => s.replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, max);

export async function sendMail(m: Mail) {
  if (!mailReady()) throw new Error("Email sending is not set up (SMTP_URL and MAIL_FROM).");
  transport ??= nodemailer.createTransport(config.smtpUrl);
  await transport.sendMail({ from: config.mailFrom, to: m.to, subject: oneLine(m.subject, 200), text: m.text, replyTo: m.replyTo });
}
