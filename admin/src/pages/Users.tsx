import { useState, type FormEvent } from "react";
import { UserPlus } from "lucide-react";
import { ApiError, api, post, when, type Role } from "../api";
import { useData } from "../useData";
import { useSession } from "../session";

type User = { id: string; email: string; name: string; role: Role; disabled: boolean; totpEnabled: boolean; mustChangePassword: boolean; lastLoginAt: string | null };
const ROLE_TEXT: Record<Role, string> = { admin: "Admin: everything, including people", editor: "Editor: products, renders, publish", viewer: "Viewer: visits only" };

export default function Users() {
  const { me } = useSession();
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
      setMsg(e instanceof Error ? e.message : "Not done.");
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
      <div className="page-head"><div><h1>People</h1><p>Who can sign in to the dashboard. Admins must use two-factor sign-in.</p></div></div>
      {error && <p className="note">{error}</p>}
      {msg && <p className="note" role="alert" style={{ marginBottom: "1rem" }}>{msg}</p>}
      {secret && (
        <div className="card" style={{ marginBottom: "1rem" }} role="status">
          <h2>Temporary password for {secret.who}</h2>
          <p className="small soft" style={{ margin: "0.25rem 0 0.75rem" }}>Shown once. Give it to them in person or by phone, not by email. They choose their own at first sign-in.</p>
          <p className="once">{secret.password}</p>
          <button className="btn btn-ghost btn-small" style={{ marginTop: "0.75rem" }} onClick={() => setSecret(null)}>Done</button>
        </div>
      )}
      <div className="stack">
        <section className="card" style={{ padding: 0 }}>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Name</th><th>Role</th><th>Sign-in</th><th>Last sign-in</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {data?.map((u) => (
                  <tr key={u.id} style={{ opacity: u.disabled ? 0.6 : 1 }}>
                    <td><strong style={{ fontWeight: 600 }}>{u.name}</strong>{u.id === me.id && <span className="small soft"> (you)</span>}<br /><span className="small soft">{u.email}</span></td>
                    <td>
                      <select className="input" style={{ minWidth: "8rem" }} value={u.role} aria-label={`Role of ${u.name}`}
                        onChange={(e) => act(() => api("PATCH", `/api/users/${u.id}`, { role: e.target.value }))}>
                        {(["admin", "editor", "viewer"] as Role[]).map((r) => <option key={r} value={r} title={ROLE_TEXT[r]}>{r[0].toUpperCase() + r.slice(1)}</option>)}
                      </select>
                    </td>
                    <td className="small">
                      {u.disabled ? <span className="badge bad">Blocked</span> : u.mustChangePassword ? <span className="badge">Has a temporary password</span> : u.totpEnabled ? <span className="badge ok">Two-factor on</span> : <span className="badge">Password only</span>}
                    </td>
                    <td className="small soft">{when(u.lastLoginAt)}</td>
                    <td>
                      <div className="row" style={{ flexWrap: "nowrap" }}>
                        <button className="btn btn-quiet btn-small" onClick={() => confirm(`Give ${u.name} a new temporary password? They are signed out everywhere.`) &&
                          act(async () => setSecret({ who: u.email, password: (await post<{ temporaryPassword: string }>(`/api/users/${u.id}/reset-password`)).temporaryPassword }))}>Reset password</button>
                        {u.totpEnabled && <button className="btn btn-quiet btn-small" onClick={() => confirm(`Reset two-factor for ${u.name}? They set it up again at next sign-in.`) && act(() => post(`/api/users/${u.id}/reset-2fa`))}>Reset two-factor</button>}
                        {u.id !== me.id && (
                          <button className="btn btn-quiet btn-small" onClick={() => act(() => api("PATCH", `/api/users/${u.id}`, { disabled: !u.disabled }))}>{u.disabled ? "Unblock" : "Block"}</button>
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
          <h2>Add a person</h2>
          <form className="grid" onSubmit={create} noValidate style={{ marginTop: "1rem" }}>
            <div className="form-grid">
              <label className="field">Name<input className="input" name="name" required minLength={2} aria-invalid={!!fields.name} /></label>
              <label className="field">Email<input className="input" name="email" type="email" required aria-invalid={!!fields.email} /></label>
              <label className="field">Role<select className="input" name="role" defaultValue="editor">{(["viewer", "editor", "admin"] as Role[]).map((r) => <option key={r} value={r}>{ROLE_TEXT[r]}</option>)}</select></label>
            </div>
            {Object.values(fields).map((f) => <p key={f} className="error">{f}</p>)}
            <button className="btn" style={{ justifySelf: "start" }}><UserPlus aria-hidden /> Add</button>
          </form>
        </section>
      </div>
    </>
  );
}
