import { useState, type FormEvent } from "react";
import { post } from "../api";
import { PasswordForm, TotpSetup, useSession } from "../session";
import { useT } from "../i18n";

export default function Account() {
  const { me, refresh } = useSession();
  const { t } = useT("account");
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
      setErr(x instanceof Error && x.message !== t("common:errors.checkFields") ? x.message : t("wrongPassword"));
    }
  };
  return (
    <>
      <div className="page-head"><div><h1>{t("title")}</h1><p>{me.name}, {me.email}</p></div></div>
      <div className="grid-2" style={{ alignItems: "start" }}>
        <section className="card">
          <h2>{t("password")}</h2>
          <div style={{ marginTop: "1rem" }}>
            {done ? <p role="status">{done}</p> : <PasswordForm onDone={() => setDone(t("changed"))} />}
          </div>
        </section>
        <section className="card grid">
          <h2>{t("twoFactor.title")}</h2>
          {me.totpEnabled ? (
            me.role === "admin" ? <p>{t("twoFactor.onAdmin")}</p> : (
              <form className="grid" onSubmit={disable}>
                <p>{t("twoFactor.onConfirm")}</p>
                <label className="field">{t("password")}<input className="input" type="password" name="password" autoComplete="current-password" required /></label>
                {err && <p className="error">{err}</p>}
                <button className="btn btn-ghost" style={{ justifySelf: "start" }}>{t("twoFactor.turnOff")}</button>
              </form>
            )
          ) : setup ? <TotpSetup onDone={refresh} /> : (
            <>
              <p>{t("twoFactor.off")}</p>
              <button className="btn" style={{ justifySelf: "start" }} onClick={() => setSetup(true)}>{t("twoFactor.turnOn")}</button>
            </>
          )}
        </section>
      </div>
    </>
  );
}
