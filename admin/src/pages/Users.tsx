import { useState, type FormEvent } from "react";
import { UserPlus } from "lucide-react";
import { ApiError, api, post, when, type Role } from "../api";
import { useData } from "../useData";
import { useSession } from "../session";
import { useT } from "../i18n";

type User = { id: string; email: string; name: string; role: Role; disabled: boolean; totpEnabled: boolean; mustChangePassword: boolean; lastLoginAt: string | null };

export default function Users() {
  const { me } = useSession();
  const { t } = useT("users");
  const roleText = (r: Role) => t(`roleText.${r}`);
  const { data, reload, error } = useData<User[]>("/api/users");
  const [secret, setSecret] = useState<{ who: string; password: string } | null>(null);
  const [msg, setMsg] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});

  const act = async (fn: () => Promise<unknown>) => {
    setMsg("");
    try {
      await fn();
      reload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : t("notDone"));
    }
  };
  const create = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const d = new FormData(form);
    setFields({});
    try {
      const r = await post<{ temporaryPassword: string }>("/api/users", { email: d.get("email"), name: d.get("name"), role: d.get("role") });
      setSecret({ who: String(d.get("email")), password: r.temporaryPassword });
      form.reset();
      reload();
    } catch (err) {
      if (err instanceof ApiError) {
        setFields(err.fields);
        if (!Object.keys(err.fields).length) setMsg(err.message);
      }
    }
  };

  return (
    <>
      <div className="page-head"><div><h1>{t("title")}</h1><p>{t("intro")}</p></div></div>
      {error && <p className="note">{error}</p>}
      {msg && <p className="note" role="alert" style={{ marginBottom: "1rem" }}>{msg}</p>}
      {secret && (
        <div className="card" style={{ marginBottom: "1rem" }} role="status">
          <h2>{t("temporary.title", { who: secret.who })}</h2>
          <p className="small soft" style={{ margin: "0.25rem 0 0.75rem" }}>{t("temporary.note")}</p>
          <p className="once">{secret.password}</p>
          <button className="btn btn-ghost btn-small" style={{ marginTop: "0.75rem" }} onClick={() => setSecret(null)}>{t("common:done")}</button>
        </div>
      )}
      <div className="stack">
        <section className="card" style={{ padding: 0 }}>
          <div className="table-wrap">
            <table>
              <thead><tr><th>{t("col.name")}</th><th>{t("col.role")}</th><th>{t("col.signIn")}</th><th>{t("col.lastSignIn")}</th><th><span className="sr-only">{t("col.actions")}</span></th></tr></thead>
              <tbody>
                {data?.map((u) => (
                  <tr key={u.id} style={{ opacity: u.disabled ? 0.6 : 1 }}>
                    <td><strong style={{ fontWeight: 600 }}>{u.name}</strong>{u.id === me.id && <span className="small soft"> ({t("you")})</span>}<br /><span className="small soft">{u.email}</span></td>
                    <td>
                      <select className="input" style={{ minWidth: "8rem" }} value={u.role} aria-label={t("roleOf", { name: u.name })}
                        onChange={(e) => act(() => api("PATCH", `/api/users/${u.id}`, { role: e.target.value }))}>
                        {(["admin", "editor", "viewer"] as Role[]).map((r) => <option key={r} value={r} title={roleText(r)}>{t(`common:roles.${r}`)}</option>)}
                      </select>
                    </td>
                    <td className="small">
                      {u.disabled ? <span className="badge bad">{t("state.blocked")}</span> : u.mustChangePassword ? <span className="badge">{t("state.temporary")}</span> : u.totpEnabled ? <span className="badge ok">{t("state.twoFactor")}</span> : <span className="badge">{t("state.passwordOnly")}</span>}
                    </td>
                    <td className="small soft">{when(u.lastLoginAt)}</td>
                    <td>
                      <div className="row" style={{ flexWrap: "nowrap" }}>
                        <button className="btn btn-quiet btn-small" onClick={() => confirm(t("confirmReset", { name: u.name })) &&
                          act(async () => setSecret({ who: u.email, password: (await post<{ temporaryPassword: string }>(`/api/users/${u.id}/reset-password`)).temporaryPassword }))}>{t("resetPassword")}</button>
                        {u.totpEnabled && <button className="btn btn-quiet btn-small" onClick={() => confirm(t("confirmReset2fa", { name: u.name })) && act(() => post(`/api/users/${u.id}/reset-2fa`))}>{t("reset2fa")}</button>}
                        {u.id !== me.id && (
                          <button className="btn btn-quiet btn-small" onClick={() => act(() => api("PATCH", `/api/users/${u.id}`, { disabled: !u.disabled }))}>{u.disabled ? t("unblock") : t("block")}</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="card">
          <h2>{t("add.title")}</h2>
          <form className="grid" onSubmit={create} noValidate style={{ marginTop: "1rem" }}>
            <div className="form-grid">
              <label className="field">{t("add.name")}<input className="input" name="name" required minLength={2} aria-invalid={!!fields.name} /></label>
              <label className="field">{t("add.email")}<input className="input" name="email" type="email" required aria-invalid={!!fields.email} /></label>
              <label className="field">{t("add.role")}<select className="input" name="role" defaultValue="editor">{(["viewer", "editor", "admin"] as Role[]).map((r) => <option key={r} value={r}>{roleText(r)}</option>)}</select></label>
            </div>
            {Object.values(fields).map((f) => <p key={f} className="error">{f}</p>)}
            <button className="btn" style={{ justifySelf: "start" }}><UserPlus aria-hidden /> {t("common:add")}</button>
          </form>
        </section>
      </div>
    </>
  );
}
