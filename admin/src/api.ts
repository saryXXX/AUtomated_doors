/** Talks to the GAAP API. Every change carries the header the API checks against cross-site requests;
 *  every request names the dashboard's language, so the API answers its messages in it. */
import { lang, locale, t } from "./i18n";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields: Record<string, string> = {},
    public body: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

export async function api<T = unknown>(method: string, path: string, body?: unknown): Promise<T> {
  const form = body instanceof FormData;
  const res = await fetch(path, {
    method,
    credentials: "same-origin",
    headers: {
      accept: "application/json",
      "x-gaap-lang": lang,
      ...(method !== "GET" && { "x-gaap-admin": "1" }),
      ...(body !== undefined && !form && { "content-type": "application/json" }),
    },
    body: body === undefined ? undefined : form ? body : JSON.stringify(body),
  });
  if (res.status === 204) return undefined as T;
  const data = res.headers.get("content-type")?.includes("json") ? await res.json() : {};
  if (!res.ok) {
    const fields = (data.errors ?? {}) as Record<string, string>;
    const msg = data.error ?? (Object.keys(fields).length ? t("errors.checkFields") : t("errors.status", { status: res.status }));
    if (res.status === 401 && path !== "/api/auth/me") window.dispatchEvent(new Event("gaap:signed-out"));
    if (res.status === 403 && data.setup) window.dispatchEvent(new Event("gaap:setup"));
    throw new ApiError(res.status, msg, fields, data);
  }
  return data as T;
}

export const get = <T>(path: string) => api<T>("GET", path);
export const post = <T>(path: string, body?: unknown) => api<T>("POST", path, body ?? {});

/** Upload with progress (fetch cannot report upload progress). */
export function upload<T>(path: string, form: FormData, onProgress: (share: number) => void): Promise<T> {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open("POST", path);
    x.setRequestHeader("x-gaap-admin", "1");
    x.setRequestHeader("x-gaap-lang", lang);
    x.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    x.onload = () => {
      let data: Record<string, unknown> = {};
      try {
        data = JSON.parse(x.responseText);
      } catch {
        /* not JSON */
      }
      if (x.status >= 200 && x.status < 300) resolve(data as T);
      else reject(new ApiError(x.status, (data.error as string) ?? t("errors.uploadFailed", { status: x.status })));
    };
    x.onerror = () => reject(new ApiError(0, t("errors.uploadOffline")));
    x.send(form);
  });
}

export type Role = "admin" | "editor" | "viewer";
export type Me = {
  id: string;
  email: string;
  name: string;
  role: Role;
  totpEnabled: boolean;
  needsCode: boolean;
  setup: { password: boolean; totp: boolean };
};
export const can = (me: Me | null, role: Role) => !!me && ["viewer", "editor", "admin"].indexOf(me.role) >= ["viewer", "editor", "admin"].indexOf(role);

export type Video = { asset: string; mp4: string; webm: string; poster: string; width: number; height: number; seconds: number };
export type Photo = {
  asset: string; src: string; srcSet: string; width: number; height: number; alt: string;
  focal: { x: number; y: number }; motion: "push-in" | "drift" | "reveal" | "still"; clip?: Video;
  /** French alt text; empty shows `alt` on the French site. */
  altFr?: string;
};
export type Spin = { asset: string; dir: string; count: number; edge: string };
export type Door = { type: string; widthMm: number; heightMm: number; finish: string; glazing: string; marking: boolean };
export type Product = {
  slug: string; name: string; category: string; purchase: "standard" | "quote"; priceMinor?: number;
  summary: string; description: string; drawing: string; specs: { label: string; value: string; labelFr?: string; valueFr?: string }[]; industries: string[];
  photos?: Photo[]; spin?: Spin; door?: Door; film?: Video; demo: boolean;
  /** French text. An empty field shows the English one on the French site. */
  nameFr?: string; summaryFr?: string; descriptionFr?: string;
};
export type Options = {
  categories: string[]; drawings: string[]; industries: string[]; motions: Photo["motion"][];
  door: { types: string[]; finishes: string[]; glazing: string[] };
};
export type RenderJob = {
  id: number; kind: "spin" | "clip"; status: "queued" | "rendering" | "done" | "failed" | "cancelled";
  productSlug: string | null; progress: number; error: string | null; input: Record<string, unknown>;
  createdAt: string; finishedAt: string | null; agent: { name: string } | null; createdBy: { name: string } | null;
};

/** Site paths (media/u/...) are served from the site root. */
export const media = (p: string) => `/${p.replace(/^\//, "")}`;

export const words = (s: string) => s.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());
export const when = (iso: string | null | undefined) =>
  iso ? new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Tunis" }).format(new Date(iso)) : t("never");

/* ---------- quote and contact requests */
export type RequestStatus = "new" | "in_progress" | "replied" | "won" | "lost" | "spam";
export type RequestItem = { slug: string; name: string; qty: number };
export type RequestRow = {
  id: string; ref: string; kind: "quote" | "contact"; status: RequestStatus; name: string; company: string | null; email: string;
  location: string | null; items: RequestItem[]; createdAt: string; firstReplyAt: string | null; assignee: { id: string; name: string } | null;
};
export type RequestList = { rows: RequestRow[]; total: number; page: number; pages: number; counts: Partial<Record<RequestStatus, number>>; mail: boolean };
export type RequestEvent = {
  id: number; type: "received" | "note" | "reply" | "status" | "assign"; body: string | null; createdAt: string;
  data: { from?: RequestStatus; to?: string | null; channel?: "email" | "phone" | "in_person"; spam?: string } | null;
  mail: "queued" | "sent" | "failed" | null; mailError: string | null; author: { name: string } | null;
};
export type RequestDetail = RequestRow & {
  locale: "fr" | "en"; phone: string | null; category: string | null; requirements: string | null; message: string | null;
  products: string[]; sourcePath: string | null; country: string | null; region: string | null; city: string | null; device: string | null;
  closedAt: string | null; events: RequestEvent[];
  journey: { ts: string; kind: "view" | "quote" | "cart" | "spin"; path: string; product: string | null }[];
  others: { id: string; ref: string; kind: "quote" | "contact"; status: RequestStatus; createdAt: string }[];
  staff: { id: string; name: string }[]; names: Record<string, string>; mail: boolean;
  /** Admins only (null for others): the sender's address, its network, and its visits before the request. */
  address: { ip: string; asn: number | null; network: string | null; local: boolean; days: number; views: number; firstSeen: string | null } | null;
};
/** Request status names, read in the dashboard's language when used (common.json requestStatus). */
export const STATUS_LABEL = Object.defineProperties(
  {} as Record<RequestStatus, string>,
  Object.fromEntries(
    (["new", "in_progress", "replied", "won", "lost", "spam"] as RequestStatus[]).map((s) => [s, { enumerable: true, get: () => t(`requestStatus.${s}`) }]),
  ),
);
export const time = (iso: string) => new Intl.DateTimeFormat(locale, { timeStyle: "short", timeZone: "Africa/Tunis" }).format(new Date(iso));
