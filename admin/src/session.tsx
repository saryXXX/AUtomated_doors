import { createContext, useCallback, useContext, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { ApiError, get, post, type Me } from "./api";
import { lang, setLang, useT } from "./i18n";

type Session = { me: Me; refresh: () => Promise<void>; signOut: () => Promise<void> };
const Ctx = createContext<Session | null>(null);
export const useSession = () => useContext(Ctx)!;

/**
 * Nothing in the dashboard renders until the person is fully signed in: password, then (if set up)
 * the code from their authenticator app, then any setup the account still owes (new password, two-factor for admins).
 */
export function SessionGate({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const refresh = useCallback(async () => {
    try {
      setMe(await get<Me>("/api/auth/me"));
    } catch {
      setMe(null);
    }
  }, []);
  useEffect(() => {
    refresh();
    const out = () => setMe(null);
    const setup = () => refresh();
    window.addEventListener("gaap:signed-out", out);
    window.addEventListener("gaap:setup", setup);
    return () => {
      window.removeEventListener("gaap:signed-out", out);
      window.removeEventListener("gaap:setup", setup);
    };
  }, [refresh]);
  const signOut = useCallback(async () => {
    await post("/api/auth/logout").catch(() => {});
    setMe(null);
  }, []);

  const { t } = useT("session");
  if (me === undefined) return <div className="gate" aria-busy="true" />;
  if (!me) return <SignIn onDone={refresh} />;
  if (me.needsCode) return <CodeStep onDone={refresh} onBack={signOut} />;
  if (me.setup.password) return <Gate title={t("password.title")} intro={t("password.intro")}><PasswordForm onDone={refresh} /></Gate>;
  if (me.setup.totp) return <Gate title={t("totp.title")} intro={t("totp.intro")}><TotpSetup onDone={refresh} /></Gate>;
  return <Ctx.Provider value={{ me, refresh, signOut }}>{children}</Ctx.Provider>;
}

function Gate({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  const { t } = useT("session");
  return (
    <main className="gate">
      <div className="card">
        <div className="brand"><Logo /> {t("common:brand")}</div>
        <div className="grid" style={{ gap: "0.375rem" }}>
          <h1>{title}</h1>
          {intro && <p className="soft">{intro}</p>}
        </div>
        {children}
      </div>
    </main>
  );
}

export function Logo() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <rect x="2" y="3" width="7" height="14" rx="0.5" fill="currentColor" opacity="0.55" />
      <rect x="11" y="3" width="7" height="14" rx="0.5" fill="currentColor" />
    </svg>
  );
}

function useSubmit(run: (data: FormData) => Promise<void>) {
  const { t } = useT("session");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setFields({});
    try {
      await run(new FormData(e.currentTarget));
    } catch (err) {
      if (err instanceof ApiError) {
        setFields(err.fields);
        if (!Object.keys(err.fields).length) setError(err.message);
      } else setError(t("common:errors.generic"));
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, fields, onSubmit };
}

function SignIn({ onDone }: { onDone: () => void }) {
  const { t } = useT("session");
  const other = lang === "fr" ? "en" : "fr";
  const f = useSubmit(async (d) => {
    await post("/api/auth/login", { email: d.get("email"), password: d.get("password") });
    onDone();
  });
  return (
    <Gate title={t("signIn.title")}>
      <form className="grid" onSubmit={f.onSubmit} noValidate>
        <label className="field">{t("signIn.email")}<input className="input" name="email" type="email" autoComplete="username" required autoFocus /></label>
        <label className="field">{t("signIn.password")}<input className="input" name="password" type="password" autoComplete="current-password" required /></label>
        {f.error && <p className="error" role="alert">{f.error}</p>}
        <button className="btn" disabled={f.busy}>{f.busy ? t("signIn.busy") : t("signIn.submit")}</button>
        <p className="small soft">{t("signIn.forgot")}</p>
      </form>
      <button className="btn btn-ghost btn-small" lang={other} onClick={() => setLang(other)} aria-label={t("common:lang.switchLabel")}>{t("common:lang.switchTo")}</button>
    </Gate>
  );
}

function CodeStep({ onDone, onBack }: { onDone: () => void; onBack: () => void }) {
  const { t } = useT("session");
  const f = useSubmit(async (d) => {
    await post("/api/auth/code", { code: String(d.get("code") ?? "").replace(/\s/g, "") });
    onDone();
  });
  return (
    <Gate title={t("code.title")} intro={t("code.intro")}>
      <form className="grid" onSubmit={f.onSubmit} noValidate>
        <label className="field">{t("code.label")}<input className="input tnum" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]*" maxLength={7} required autoFocus /></label>
        {f.error && <p className="error" role="alert">{f.error}</p>}
        <button className="btn" disabled={f.busy}>{t("code.continue")}</button>
        <button type="button" className="btn btn-quiet" onClick={onBack}>{t("code.otherAccount")}</button>
      </form>
    </Gate>
  );
}

export function PasswordForm({ onDone }: { onDone: () => void }) {
  const { t } = useT("session");
  const f = useSubmit(async (d) => {
    if (d.get("next") !== d.get("again")) throw new ApiError(400, "", { again: t("password.mismatch") });
    await post("/api/auth/password", { current: d.get("current"), next: d.get("next") });
    onDone();
  });
  return (
    <form className="grid" onSubmit={f.onSubmit} noValidate>
      <label className="field">{t("password.current")}<input className="input" name="current" type="password" autoComplete="current-password" aria-invalid={!!f.fields.current} required /></label>
      {f.fields.current && <p className="error">{f.fields.current}</p>}
      <label className="field">{t("password.next")}<span className="hint">{t("password.hint")}</span>
        <input className="input" name="next" type="password" autoComplete="new-password" minLength={12} aria-invalid={!!f.fields.next} required /></label>
      {f.fields.next && <p className="error">{f.fields.next}</p>}
      <label className="field">{t("password.again")}<input className="input" name="again" type="password" autoComplete="new-password" aria-invalid={!!f.fields.again} required /></label>
      {f.fields.again && <p className="error">{f.fields.again}</p>}
      {f.error && <p className="error" role="alert">{f.error}</p>}
      <button className="btn" disabled={f.busy}>{t("password.save")}</button>
    </form>
  );
}

export function TotpSetup({ onDone }: { onDone: () => void }) {
  const { t } = useT("session");
  const [start, setStart] = useState<{ secret: string; qr: string } | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    post<{ secret: string; qr: string; enabled?: boolean }>("/api/auth/totp/start").then(
      (r) => (r.enabled ? onDone() : setStart(r)),
      (e) => setErr(e.message),
    );
  }, [onDone]);
  const f = useSubmit(async (d) => {
    await post("/api/auth/totp/confirm", { code: String(d.get("code") ?? "").replace(/\s/g, "") });
    onDone();
  });
  if (err) return <p className="error">{err}</p>;
  if (!start) return <p className="soft">{t("totp.preparing")}</p>;
  return (
    <form className="grid" onSubmit={f.onSubmit} noValidate>
      <ol className="grid small" style={{ paddingLeft: "1.1rem", margin: 0, gap: "0.5rem" }}>
        <li>{t("totp.step1")}</li>
        <li>{t("totp.step2")}</li>
      </ol>
      {/* The SVG comes from our own server's QR encoder, not from user input. */}
      <div className="qr" dangerouslySetInnerHTML={{ __html: start.qr }} />
      <details className="small"><summary>{t("totp.cantScan")}</summary><p className="secret">{start.secret}</p></details>
      <label className="field">{t("totp.code")}<input className="input tnum" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} aria-invalid={!!f.fields.code} required /></label>
      {f.fields.code && <p className="error">{f.fields.code}</p>}
      {f.error && <p className="error" role="alert">{f.error}</p>}
      <button className="btn" disabled={f.busy}>{t("totp.submit")}</button>
    </form>
  );
}
