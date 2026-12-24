import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { STATUS_LABEL, when, type RequestList, type RequestStatus } from "../api";
import { useData } from "../useData";
import { fmt } from "../charts/charts";

const TABS: { key: string; label: string; count: (c: RequestList["counts"]) => number | null }[] = [
  { key: "open", label: "To answer", count: (c) => (c.new ?? 0) + (c.in_progress ?? 0) },
  { key: "replied", label: "Answered", count: (c) => c.replied ?? 0 },
  { key: "won", label: "Won", count: (c) => c.won ?? 0 },
  { key: "lost", label: "Lost", count: (c) => c.lost ?? 0 },
  { key: "spam", label: "Spam", count: (c) => c.spam ?? 0 },
  { key: "all", label: "All", count: () => null },
];

export function StatusBadge({ status }: { status: RequestStatus }) {
  return <span className={`badge status-${status}`}>{STATUS_LABEL[status]}</span>;
}

export default function Requests() {
  const [params, setParams] = useSearchParams();
  const status = params.get("status") ?? "open";
  const kind = params.get("kind") ?? "";
  const page = Number(params.get("page")) || 1;
  const [term, setTerm] = useState(params.get("q") ?? "");
  const q = params.get("q") ?? "";

  // Search as the person types, a moment after they stop.
  useEffect(() => {
    if (term === q) return;
    const t = setTimeout(() => set({ q: term, page: "" }), 300);
    return () => clearTimeout(t);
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
          <h1>Requests</h1>
          <p>Quote requests and messages sent from the site. Only editors and admins can see them, because they hold names and contact details.</p>
        </div>
      </div>
      {data && !data.mail && (
        <p className="note" style={{ marginBottom: "1.25rem" }}>
          Email replies are not set up yet. Read each request here, answer by phone or from your own mailbox, then use Mark as answered so the statistics stay right.
        </p>
      )}
      <div className="filters" role="group" aria-label="Filter requests">
        <div className="seg seg-scroll">
          {TABS.map((t) => {
            const n = data ? t.count(data.counts) : null;
            return (
              <button key={t.key} aria-pressed={status === t.key} onClick={() => set({ status: t.key === "open" ? "" : t.key, page: "" })}>
                {t.label}{n !== null && n > 0 && <span className="count tnum">{fmt.format(n)}</span>}
              </button>
            );
          })}
        </div>
        <select className="input input-small" aria-label="Kind" value={kind} onChange={(e) => set({ kind: e.target.value, page: "" })}>
          <option value="">Quotes and messages</option>
          <option value="quote">Quote requests</option>
          <option value="contact">Messages</option>
        </select>
        <label className="search">
          <Search aria-hidden />
          <span className="sr-only">Search</span>
          <input className="input input-small" type="search" placeholder="Name, company, email, phone, reference" value={term} onChange={(e) => setTerm(e.target.value)} />
        </label>
        {loading && data && <span className="small soft" role="status">Updating</span>}
      </div>
      {error && <p className="note" role="alert">{error}</p>}
      {!data ? (!error && <p className="soft">Loading</p>) : !data.rows.length ? (
        <section className="card"><p className="empty">{q ? "No request matches this search." : status === "open" ? "Nothing waiting for an answer." : "No requests here."}</p></section>
      ) : (
        <section className="card req-list" aria-label={`${data.total} requests`}>
          {data.rows.map((r) => (
            <Link key={r.id} to={`/requests/${r.id}`} className={`req-row ${r.status === "new" ? "is-new" : ""}`}>
              <span className="who">
                <b>{r.name}</b>
                <span className="soft">{[r.company, r.location].filter(Boolean).join(", ") || r.email}</span>
              </span>
              <span className="what small">
                <span className="soft">{r.kind === "quote" ? "Quote request" : "Message"} · <span className="tnum">{r.ref}</span></span>
                {r.items.length > 0 && <span className="items">{r.items.map((i) => `${i.name}${i.qty > 1 ? ` × ${i.qty}` : ""}`).join(", ")}</span>}
              </span>
              <span className="state">
                <StatusBadge status={r.status} />
                <span className="small soft">{r.assignee ? r.assignee.name : "Not assigned"}</span>
              </span>
              <span className="small soft when tnum">{when(r.createdAt)}</span>
            </Link>
          ))}
        </section>
      )}
      {data && data.pages > 1 && (
        <div className="row" style={{ marginTop: "1rem" }}>
          <button className="btn btn-ghost btn-small" disabled={page <= 1} onClick={() => set({ page: String(page - 1) })}>Newer</button>
          <span className="small soft tnum">Page {page} of {data.pages}</span>
          <button className="btn btn-ghost btn-small" disabled={page >= data.pages} onClick={() => set({ page: String(page + 1) })}>Older</button>
        </div>
      )}
    </>
  );
}
