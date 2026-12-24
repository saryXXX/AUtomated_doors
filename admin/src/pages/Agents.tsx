import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { api, post, when } from "../api";
import { useData } from "../useData";
import { useT } from "../i18n";

type Agent = { id: string; name: string; disabled: boolean; createdAt: string; lastSeenAt: string | null; info: { host?: string; blender?: string; gpus?: Record<string, string[]> } };

export default function Agents() {
  const { t } = useT("agents");
  const { data, reload } = useData<Agent[]>("/api/render-agents", { every: 15000 });
  const [token, setToken] = useState<{ name: string; token: string } | null>(null);
  const [msg, setMsg] = useState("");
  const add = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const name = String(new FormData(form).get("name") ?? "").trim();
    try {
      const r = await post<{ token: string }>("/api/render-agents", { name });
      setToken({ name, token: r.token });
      form.reset();
      reload();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : t("notAdded"));
    }
  };
  const online = (a: Agent) => !a.disabled && a.lastSeenAt && Date.now() - Date.parse(a.lastSeenAt) < 60_000;
  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t("title")}</h1>
          <p>{t("intro")}</p>
        </div>
      </div>
      {msg && <p className="note" role="alert">{msg}</p>}
      {token && (
        <div className="card" style={{ marginBottom: "1rem" }} role="status">
          <h2>{t("token.title", { name: token.name })}</h2>
          <p className="small soft" style={{ margin: "0.25rem 0 0.75rem" }}>{t("token.note")}</p>
          <p className="once">{token.token}</p>
          <button className="btn btn-ghost btn-small" style={{ marginTop: "0.75rem" }} onClick={() => setToken(null)}>{t("common:done")}</button>
        </div>
      )}
      <div className="stack">
        <section className="card" style={{ padding: 0 }}>
          <div className="table-wrap">
            <table>
              <thead><tr><th>{t("col.pc")}</th><th>{t("col.state")}</th><th>{t("col.blender")}</th><th>{t("col.lastSeen")}</th><th><span className="sr-only">{t("col.actions")}</span></th></tr></thead>
              <tbody>
                {data?.length ? data.map((a) => (
                  <tr key={a.id}>
                    <td><strong style={{ fontWeight: 600 }}>{a.name}</strong>{a.info.host && <><br /><span className="small soft">{a.info.host}</span></>}</td>
                    <td>{a.disabled ? <span className="badge bad">{t("state.disabled")}</span> : online(a) ? <span className="badge ok">{t("state.online")}</span> : <span className="badge">{t("state.offline")}</span>}</td>
                    <td className="small">{a.info.blender ? `Blender ${a.info.blender}` : t("notConnected")}{a.info.gpus && Object.entries(a.info.gpus).map(([k, v]) => <span key={k} className="soft"><br />{t("gpu", { name: k, cards: v.join(", ") })}</span>)}</td>
                    <td className="small soft">{when(a.lastSeenAt)}</td>
                    <td><button className="btn btn-quiet btn-small" onClick={() => api("PATCH", `/api/render-agents/${a.id}`, { disabled: !a.disabled }).then(reload)}>{a.disabled ? t("enable") : t("disable")}</button></td>
                  </tr>
                )) : <tr><td colSpan={5} className="soft">{t("none")}</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
        <section className="card">
          <h2>{t("add.title")}</h2>
          <form className="row" onSubmit={add} style={{ marginTop: "1rem", alignItems: "end" }}>
            <label className="field" style={{ flex: "1 1 16rem" }}>{t("add.name")}<input className="input" name="name" required minLength={2} maxLength={60} placeholder={t("add.placeholder")} /></label>
            <button className="btn"><Plus aria-hidden /> {t("common:add")}</button>
          </form>
        </section>
      </div>
    </>
  );
}
