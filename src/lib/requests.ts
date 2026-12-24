/**
 * Sends quote and contact requests to GAAP's server. Only builds made by the server's publisher
 * (VITE_STATS=1) have a server to send to; the GitHub Pages copy keeps requests in the browser.
 */
import type { Lang } from "./lang";

export const ONLINE = import.meta.env.VITE_STATS === "1";
const URL_ = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/api/requests`;

export type RequestPayload = {
  kind: "quote" | "contact";
  /** The language of the page the request was sent from; the team replies in it. */
  locale: Lang;
  name: string;
  company: string;
  email: string;
  phone: string;
  location: string;
  category: string;
  requirements: string;
  message: string;
  items: { slug: string; qty: number }[];
  product?: string;
  path: string;
  w: number;
  /** The hidden field: people leave it empty. */
  website: string;
  /** How long the form was on screen, in milliseconds. */
  elapsed: number;
};

export type SendResult =
  | { ok: true; ref: string }
  | { ok: false; reason: "fields"; errors: Record<string, string> }
  | { ok: false; reason: "busy" | "failed" };

export async function sendRequest(body: RequestPayload): Promise<SendResult> {
  try {
    const res = await fetch(URL_, {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && typeof data.ref === "string") return { ok: true, ref: data.ref };
    if (res.status === 400 && data.errors) return { ok: false, reason: "fields", errors: data.errors };
    if (res.status === 429) return { ok: false, reason: "busy" };
    return { ok: false, reason: "failed" };
  } catch {
    return { ok: false, reason: "failed" };
  }
}
