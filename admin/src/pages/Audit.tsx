import { useState } from "react";
import { get, when } from "../api";
import { useData } from "../useData";

type Entry = { id: number; ts: string; action: string; target: string | null; detail: unknown; user: { name: string; email: string } | null };

export default function Audit() {
  const { data } = useData<Entry[]>("/api/audit");
  const [more, setMore] = useState<Entry[]>([]);
  const [end, setEnd] = useState(false);
  const rows = [...(data ?? []), ...more];
  const next = async () => {
    const last = rows.at(-1);
    if (!last) return;
    const r = await get<Entry[]>(`/api/audit?before=${last.id}`);
    setMore((m) => [...m, ...r]);
    if (r.length < 100) setEnd(true);
  };
  return (
    <>
      <div className="page-head"><div><h1>Activity log</h1><p>Every sign-in, change, render and publish, newest first.</p></div></div>
      <section className="card" style={{ padding: 0 }}>
        <div className="table-wrap">
          <table>
            <thead><tr><th>When</th><th>Who</th><th>What</th><th>On</th></tr></thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.id}>
                  <td className="small soft" style={{ whiteSpace: "nowrap" }}>{when(e.ts)}</td>
                  <td className="small">{e.user?.name ?? "System"}</td>
                  <td className="small"><code>{e.action}</code></td>
                  <td className="small" style={{ wordBreak: "break-word" }}>{e.target}{e.detail ? <span className="soft"> {JSON.stringify(e.detail)}</span> : null}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {rows.length >= 100 && !end && <button className="btn btn-ghost" style={{ marginTop: "1rem" }} onClick={next}>Show older</button>}
    </>
  );
}
