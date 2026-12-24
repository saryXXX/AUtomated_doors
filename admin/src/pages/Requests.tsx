import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { when, type RequestList, type RequestStatus } from "../api";
import { useData } from "../useData";
import { fmt } from "../charts/charts";
import { useT } from "../i18n";

/** Tabs by key; each label is requests:tabs.<key>. */
const TABS: { key: string; count: (c: RequestList["counts"]) => number | null }[] = [
  { key: "open", count: (c) => (c.new ?? 0) + (c.in_progress ?? 0) },
  { key: "replied", count: (c) => c.replied ?? 0 },
  { key: "won", count: (c) => c.won ?? 0 },
  { key: "lost", count: (c) => c.lost ?? 0 },
  { key: "spam", count: (c) => c.spam ?? 0 },
  { key: "all", count: () => null },
];

export function StatusBadge({ status }: { status: RequestStatus }) {
  const { t } = useT("requests");
  return <span className={`badge status-${status}`}>{t(`status.${status}`)}</span>;
}

export default function Requests() {
  const { t } = useT("requests");
  const [params, setParams] = useSearchParams();
  const status = params.get("status") ?? "open";
  const kind = params.get("kind") ?? "";
  const page = Number(params.get("page")) || 1;
  const [term, setTerm] = useState(params.get("q") ?? "");
  const q = params.get("q") ?? "";

  // Search as the person types, a moment after they stop.
  useEffect(() => {
    if (term === q) return;
    const timer = setTimeout(() => set({ q: term, page: "" }), 300);
    return () => clearTimeout(timer);
  });

  function set(next: Record<string, string>) {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(next)) v ? p.set(k, v) : p.delete(k);
    setParams(p, { replace: true });
  }

  const path = `/api/requests?status=${status}${kind ? `&kind=${kind}` : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}&page=${page}`;
  const { data, error, loading } = useData<RequestList>(path, { every: 60_000 });

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t("title")}</h1>
          <p>{t("intro")}</p>
        </div>
      </div>
      {data && !data.mail && (
        <p className="note" style={{ marginBottom: "1.25rem" }}>
          {t("mailOff")}
        </p>
      )}
      <div className="filters" role="group" aria-label={t("filter")}>
        <div className="seg seg-scroll">
          {TABS.map((tab) => {
            const n = data ? tab.count(data.counts) : null;
            return (
              <button key={tab.key} aria-pressed={status === tab.key} onClick={() => set({ status: tab.key === "open" ? "" : tab.key, page: "" })}>
                {t(`tabs.${tab.key}`)}{n !== null && n > 0 && <span className="count tnum">{fmt.format(n)}</span>}
              </button>
            );
          })}
        </div>
        <select className="input input-small" aria-label={t("kind.label")} value={kind} onChange={(e) => set({ kind: e.target.value, page: "" })}>
          <option value="">{t("kind.all")}</option>
          <option value="quote">{t("kind.quote")}</option>
          <option value="contact">{t("kind.contact")}</option>
        </select>
        <label className="search">
          <Search aria-hidden />
          <span className="sr-only">{t("search")}</span>
          <input className="input input-small" type="search" placeholder={t("searchPlaceholder")} value={term} onChange={(e) => setTerm(e.target.value)} />
        </label>
        {loading && data && <span className="small soft" role="status">{t("updating")}</span>}
      </div>
      {error && <p className="note" role="alert">{error}</p>}
      {!data ? (!error && <p className="soft">{t("loading")}</p>) : !data.rows.length ? (
        <section className="card"><p className="empty">{q ? t("empty.search") : status === "open" ? t("empty.open") : t("empty.other")}</p></section>
      ) : (
        <section className="card req-list" aria-label={t("list", { count: data.total })}>
          {data.rows.map((r) => (
            <Link key={r.id} to={`/requests/${r.id}`} className={`req-row ${r.status === "new" ? "is-new" : ""}`}>
              <span className="who">
                <b>{r.name}</b>
                <span className="soft">{[r.company, r.location].filter(Boolean).join(", ") || r.email}</span>
              </span>
              <span className="what small">
                <span className="soft">{r.kind === "quote" ? t("quoteRequest") : t("message")} · <span className="tnum">{r.ref}</span></span>
                {r.items.length > 0 && <span className="items">{r.items.map((i) => `${i.name}${i.qty > 1 ? ` × ${i.qty}` : ""}`).join(", ")}</span>}
              </span>
              <span className="state">
                <StatusBadge status={r.status} />
                <span className="small soft">{r.assignee ? r.assignee.name : t("notAssigned")}</span>
              </span>
              <span className="small soft when tnum">{when(r.createdAt)}</span>
            </Link>
          ))}
        </section>
      )}
      {data && data.pages > 1 && (
        <div className="row" style={{ marginTop: "1rem" }}>
          <button className="btn btn-ghost btn-small" disabled={page <= 1} onClick={() => set({ page: String(page - 1) })}>{t("newer")}</button>
          <span className="small soft tnum">{t("pageOf", { page, pages: data.pages })}</span>
          <button className="btn btn-ghost btn-small" disabled={page >= data.pages} onClick={() => set({ page: String(page + 1) })}>{t("older")}</button>
        </div>
      )}
    </>
  );
}
