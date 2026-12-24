import { useState, type FormEvent } from "react";
import { post } from "../api";
import { PasswordForm, TotpSetup, useSession } from "../session";

export default function Account() {
  const { me, refresh } = useSession();
  const [done, setDone] = useState("");
  const [setup, setSetup] = useState(false);
  const [err, setErr] = useState("");
  const disable = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErr("");
    try {
      await post("/api/auth/totp/disable", { password: new FormData(e.currentTarget).get("password") });
      await refresh();
    } catch (x) {
      setErr(x instanceof Error && x.message !== "Check the highlighted fields." ? x.message : "Wrong password.");
    }
  };
  return (
    <>
      <div className="page-head"><div><h1>Your account</h1><p>{me.name}, {me.email}</p></div></div>
      <div className="grid-2" style={{ alignItems: "start" }}>
        <section className="card">
          <h2>Password</h2>
          <div style={{ marginTop: "1rem" }}>
            {done ? <p role="status">{done}</p> : <PasswordForm onDone={() => setDone("Password changed. Other devices were signed out.")} />}
          </div>
        </section>
        <section className="card grid">
          <h2>Two-factor sign-in</h2>
          {me.totpEnabled ? (
            me.role === "admin" ? <p>On. Admins always use it.</p> : (
              <form className="grid" onSubmit={disable}>
                <p>On. To turn it off, confirm your password.</p>
                <label className="field">Password<input className="input" type="password" name="password" autoComplete="current-password" required /></label>
                {err && <p className="error">{err}</p>}
                <button className="btn btn-ghost" style={{ justifySelf: "start" }}>Turn off</button>
              </form>
            )
          ) : setup ? <TotpSetup onDone={refresh} /> : (
            <>
              <p>Off. With it on, signing in also needs a code from an app on your phone.</p>
              <button className="btn" style={{ justifySelf: "start" }} onClick={() => setSetup(true)}>Turn on</button>
            </>
          )}
        </section>
      </div>
    </>
  );
}
