/**
 * Visit counting for the GAAP dashboard. No cookies and nothing stored in the browser. The server keeps
 * a daily visitor code, and the address itself for 90 days, for admins only (see the privacy text in legal.json).
 * Only builds made for the server send anything (VITE_STATS=1). The GitHub Pages copy is silent.
 */
const ON = import.meta.env.VITE_STATS === "1";
const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
const URL_ = `${BASE}/api/collect`;

export type TrackKind = "view" | "quote" | "cart" | "spin";

function send(body: Record<string, unknown>) {
  if (!ON || typeof navigator === "undefined") return;
  if (navigator.webdriver) return; // automated browsers are not visitors
  const data = JSON.stringify(body);
  // text/plain keeps sendBeacon a simple request: no preflight, nothing for the page to wait on.
  if (!navigator.sendBeacon?.(URL_, new Blob([data], { type: "text/plain" }))) {
    fetch(URL_, { method: "POST", body: data, headers: { "content-type": "text/plain" }, keepalive: true }).catch(() => {});
  }
}

const sitePath = () => location.pathname.slice(BASE.length) || "/";

let lastView = "";
/** One page view per address (path and query), not per re-render. */
export function trackView() {
  const p = sitePath() + location.search;
  if (p === lastView) return;
  const first = lastView === "";
  lastView = p;
  send({ k: "view", p, r: first ? document.referrer : "", w: window.innerWidth });
}

const once = new Set<string>();
/** A quote request saved, a product added to the cart, or a door turned by hand (once per product per page). */
export function track(kind: Exclude<TrackKind, "view">, slug?: string) {
  if (kind === "spin") {
    const key = `${location.pathname}|${slug}`;
    if (once.has(key)) return;
    once.add(key);
  }
  send({ k: kind, p: sitePath(), s: slug, w: window.innerWidth });
}
