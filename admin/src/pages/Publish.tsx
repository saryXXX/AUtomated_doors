import { useState } from "react";
import { Rocket } from "lucide-react";
import { can, post, when, words } from "../api";
import { useData } from "../useData";
import { useSession } from "../session";

type Info = {
  liveSince: string | null;
  recent: { id: number; status: "queued" | "building" | "live" | "failed"; reason: string; requestedAt: string; finishedAt: string | null; requestedBy: { name: string } | null; log: string | null; release: string | null }[];
  changed: { slug: string; name?: string; updatedAt: string }[];
};

export default function Publish() {
  const { me } = useSession();
  const [msg, setMsg] = useState("");
  const { data, reload } = useData<Info>("/api/publish", { every: 4000 });
  const busy = data?.recent.some((p) => p.status === "queued" || p.status === "building");
  const go = async () => {
    setMsg("");
    try {
      await post("/api/publish");
      reload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Not started.");
    }
  };
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Publish</h1>
          <p>Builds the site from the saved products and puts it live in one step. If the build or its checks fail, the current site stays as it is.</p>
        </div>
        {can(me, "editor") && <button className="btn" onClick={go} disabled={!!busy}><Rocket aria-hidden /> {busy ? "Publishing" : "Publish now"}</button>}
      </div>
      {msg && <p className="note" role="alert">{msg}</p>}
      {data && (
        <div className="stack">
          <section className="card">
            <h2>Waiting to go live</h2>
            <p className="small soft" style={{ marginTop: "0.25rem" }}>Live since {when(data.liveSince)}.</p>
            {data.changed.length ? (
              <ul style={{ margin: "1rem 0 0", paddingLeft: "1.1rem" }}>
                {data.changed.map((c) => <li key={c.slug}>{c.name ?? words(c.slug)} <span className="small soft">changed {when(c.updatedAt)}</span></li>)}
              </ul>
            ) : <p style={{ marginTop: "1rem" }}>Everything saved is live.</p>}
          </section>
          <section className="card" style={{ padding: 0 }}>
            <div style={{ padding: "1.25rem 1.25rem 0" }}><h2>Recent publishes</h2></div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Started</th><th>Status</th><th>By</th><th>Finished</th></tr></thead>
                <tbody>
                  {data.recent.map((p) => (
                    <tr key={p.id}>
                      <td className="small">{when(p.requestedAt)}</td>
                      <td>
                        <span className={`badge ${p.status === "live" ? "ok" : p.status === "failed" ? "bad" : ""}`}>{p.status === "building" ? "Building" : words(p.status)}</span>
                        {p.log && <details className="small" style={{ marginTop: "0.25rem" }}><summary>What went wrong</summary><pre style={{ whiteSpace: "pre-wrap", fontSize: "0.75rem" }}>{p.log}</pre></details>}
                      </td>
                      <td className="small">{p.requestedBy?.name ?? "Automatic"}</td>
                      <td className="small soft">{p.finishedAt ? when(p.finishedAt) : ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
