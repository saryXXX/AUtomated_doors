import { useState } from "react";
import { get, when } from "../api";
import { useData } from "../useData";
import { useT } from "../i18n";

/** The action codes the server writes (server/src audit() calls); others show as the raw code. */
const KNOWN = new Set([
  "login", "login.failed", "code.failed", "password.changed", "totp.enabled", "totp.disabled",
  "user.created", "user.changed", "user.password-reset", "user.2fa-reset",
  "media.uploaded", "media.deleted", "product.created", "product.changed", "product.deleted", "product.reordered", "product.french-added",
  "site.publish", "agent.created", "agent.enabled", "agent.disabled", "render.queued", "render.cancelled", "render.done",
  "request.changed", "request.replied", "request.answered", "request.deleted",
]);

type Entry = { id: number; ts: string; action: string; target: string | null; detail: unknown; user: { name: string; email: string } | null };

export default function Audit() {
  const { t } = useT("audit");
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
      <div className="page-head"><div><h1>{t("title")}</h1><p>{t("intro")}</p></div></div>
      <section className="card" style={{ padding: 0 }}>
        <div className="table-wrap">
          <table>
            <thead><tr><th>{t("col.when")}</th><th>{t("col.who")}</th><th>{t("col.what")}</th><th>{t("col.on")}</th></tr></thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.id}>
                  <td className="small soft" style={{ whiteSpace: "nowrap" }}>{when(e.ts)}</td>
                  <td className="small">{e.user?.name ?? t("system")}</td>
                  <td className="small">{KNOWN.has(e.action) ? <span title={e.action}>{t(`actions.${e.action.replace(/\./g, "_")}`)}</span> : <code>{e.action}</code>}</td>
                  <td className="small" style={{ wordBreak: "break-word" }}>{e.target}{e.detail ? <span className="soft"> {JSON.stringify(e.detail)}</span> : null}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {rows.length >= 100 && !end && <button className="btn btn-ghost" style={{ marginTop: "1rem" }} onClick={next}>{t("older")}</button>}
    </>
  );
}
