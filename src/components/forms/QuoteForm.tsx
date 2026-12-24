import { useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { categories } from "../../data/categories";
import { company } from "../../data/company";
import { ONLINE, sendRequest } from "../../lib/requests";
import { productBySlug } from "../../data/products";
import { useShop } from "../../context/store";
import { useT } from "../../i18n";
import { lang } from "../../lib/lang";
import type { CartLine, QuoteRequest } from "../../types";

type Fields = Omit<QuoteRequest, "id" | "createdAt" | "items">;
type Errors = Partial<Record<keyof Fields, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Quote request (and, with variant="contact", a general message).
 * On the site GAAP's server publishes, it is sent to the server and lands in the dashboard.
 * The GitHub Pages copy has no server: there it is kept in this browser, and the confirmation says so.
 */
export function QuoteForm({
  variant = "quote",
  initialCategory = "",
  initialRequirements = "",
  items = [],
  onCategory,
  onSaved,
}: {
  variant?: "quote" | "contact";
  initialCategory?: string;
  initialRequirements?: string;
  items?: CartLine[];
  /** Told when the chosen category changes, and when the request is saved or a new one started. */
  onCategory?: (category: string) => void;
  onSaved?: (saved: boolean) => void;
}) {
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const saveQuote = useShop((s) => s.saveQuote);
  const [errors, setErrors] = useState<Errors>({});
  const [saved, setSaved] = useState<QuoteRequest | null>(null);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState("");
  const shownAt = useRef(Date.now());
  // The form is replaced by the confirmation: move focus to it, so keyboard and screen reader users land on the answer.
  const focusOnShow = (el: HTMLHeadingElement | null) => el?.focus();
  const isQuote = variant === "quote";
  const { t, rich } = useT("form");
  const strong = (s: string) => <span className="font-semibold text-ink">{s}</span>;
  const strongNum = (s: string) => <span className="tnum font-semibold text-ink">{s}</span>;

  const validate = (f: Fields): Errors => {
    const e: Errors = {};
    if (!f.name.trim()) e.name = t("errors.name");
    if (!f.email.trim()) e.email = t("errors.email");
    else if (!EMAIL.test(f.email.trim())) e.email = t("errors.emailFormat");
    if (f.phone && !/^[+\d][\d\s().-]{5,}$/.test(f.phone.trim())) e.phone = t("errors.phone");
    if (isQuote && !f.location.trim()) e.location = t("errors.location");
    if (isQuote && !f.category) e.category = t("errors.category");
    if (isQuote && !f.requirements.trim()) e.requirements = t("errors.requirements");
    if (!isQuote && !f.message.trim()) e.message = t("errors.message");
    return e;
  };

  const submit = async (ev: React.FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    if (sending) return;
    setProblem("");
    const data = new FormData(ev.currentTarget);
    const f = Object.fromEntries(["name", "company", "email", "phone", "location", "category", "requirements", "message"].map((k) => [k, String(data.get(k) ?? "")])) as Fields;
    const errs = validate(f);
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) {
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    const record = { ...f, category: f.category || (isQuote ? "" : t("generalEnquiry")), items };
    if (!ONLINE) {
      setSaved(saveQuote(record));
      onSaved?.(true);
      return;
    }
    setSending(true);
    const r = await sendRequest({
      ...f, kind: variant, locale: lang, items: items.map((l) => ({ slug: l.slug, qty: l.qty })),
      product: new URLSearchParams(location.search).get("product") ?? undefined,
      path: location.pathname, w: window.innerWidth, website: String(data.get("website") ?? ""), elapsed: Date.now() - shownAt.current,
    });
    setSending(false);
    if (r.ok) {
      setSaved(saveQuote({ ...record, ref: r.ref }));
      onSaved?.(true);
    } else if (r.reason === "fields") {
      setErrors(r.errors as Errors);
      formRef.current?.querySelector<HTMLElement>(`[name="${Object.keys(r.errors)[0]}"]`)?.focus();
    } else {
      setProblem(t(r.reason === "busy" ? "problem.busy" : isQuote ? "problem.failedQuote" : "problem.failedContact", { phone: company.phone }));
    }
  };

  if (saved) {
    return (
      <div className="grid content-start gap-5 self-start rounded-sm border border-line bg-[#fbfaf7] p-6 md:p-8" role="status" aria-live="polite">
        {saved.ref ? (
          <>
            <h2 ref={focusOnShow} tabIndex={-1} className="font-display text-2xl outline-none">{t(isQuote ? "sent.titleQuote" : "sent.titleContact")}</h2>
            <p className="measure text-ink-soft">
              {rich(isQuote ? "sent.bodyQuote" : "sent.bodyContact", { email: strong, ref: strongNum }, { company: company.name, email: saved.email, ref: saved.ref })}
            </p>
          </>
        ) : (
          <>
            <h2 ref={focusOnShow} tabIndex={-1} className="font-display text-2xl outline-none">{t(isQuote ? "saved.titleQuote" : "saved.titleContact")}</h2>
            <p className="measure text-ink-soft">
              {rich(isQuote ? "saved.bodyQuote" : "saved.bodyContact", { ref: strongNum }, { phone: company.phone, ref: saved.id.slice(0, 8).toUpperCase() })}
            </p>
          </>
        )}
        <div className="flex flex-wrap gap-3">
          <Link to="/products" className="btn btn-primary">
            {t("backToProducts")}
          </Link>
          <button type="button" className="btn btn-ghost" onClick={() => ((shownAt.current = Date.now()), setSaved(null), onSaved?.(false), onCategory?.(initialCategory))}>
            {t("sendAnother")}
          </button>
        </div>
      </div>
    );
  }

  const field = (name: keyof Fields, label: string, opts: { type?: string; required?: boolean; autoComplete?: string; textarea?: boolean; hint?: string; defaultValue?: string } = {}) => {
    const fid = `${id}-${name}`;
    const err = errors[name];
    const describedBy = [err && `${fid}-err`, opts.hint && `${fid}-hint`].filter(Boolean).join(" ") || undefined;
    const common = {
      id: fid,
      name,
      className: "field",
      "aria-invalid": err ? true : undefined,
      "aria-describedby": describedBy,
      autoComplete: opts.autoComplete,
      defaultValue: opts.defaultValue,
      required: opts.required,
    };
    return (
      <div className="grid gap-1.5">
        <label htmlFor={fid} className="text-sm font-semibold">
          {label} {!opts.required && <span className="font-normal text-ink-soft">{t("optional")}</span>}
        </label>
        {opts.hint && (
          <p id={`${fid}-hint`} className="text-sm text-ink-soft">
            {opts.hint}
          </p>
        )}
        {opts.textarea ? <textarea {...common} /> : <input type={opts.type ?? "text"} {...common} />}
        {err && (
          <p id={`${fid}-err`} className="text-sm font-medium text-danger">
            {err}
          </p>
        )}
      </div>
    );
  };

  return (
    <form ref={formRef} method="post" action="#" noValidate onSubmit={submit} className="grid gap-5" aria-label={t(isQuote ? "aria.quote" : "aria.contact")}>
      {items.length > 0 && (
        <div className="rounded-sm border border-line bg-surface p-4">
          <p className="text-sm font-semibold">{t("cartItems")}</p>
          <ul className="mt-2 grid gap-1 text-sm text-ink-soft">
            {items.map((l) => (
              <li key={l.slug} className="tnum">
                {l.qty} × {productBySlug[l.slug]?.name ?? l.slug}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        {field("name", t("labels.name"), { required: true, autoComplete: "name" })}
        {field("company", t("labels.company"), { autoComplete: "organization" })}
        {field("email", t("labels.email"), { type: "email", required: true, autoComplete: "email" })}
        {field("phone", t("labels.phone"), { type: "tel", autoComplete: "tel" })}
      </div>
      {isQuote && (
        <>
          {field("location", t("labels.location"), { required: true, autoComplete: "address-level2", hint: t("hints.location") })}
          <div className="grid gap-1.5">
            <label htmlFor={`${id}-category`} className="text-sm font-semibold">
              {t("labels.category")}
            </label>
            <select
              id={`${id}-category`}
              name="category"
              className="field"
              defaultValue={initialCategory}
              onChange={(e) => onCategory?.(e.target.value)}
              aria-invalid={errors.category ? true : undefined}
              aria-describedby={errors.category ? `${id}-category-err` : undefined}
              required
            >
              <option value="">{t("categoryPlaceholder")}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
              <option value="not-sure">{t("notSure")}</option>
            </select>
            {errors.category && (
              <p id={`${id}-category-err`} className="text-sm font-medium text-danger">
                {errors.category}
              </p>
            )}
          </div>
          {field("requirements", t("labels.requirements"), { required: true, textarea: true, defaultValue: initialRequirements, hint: t("hints.requirements") })}
        </>
      )}
      {field("message", t(isQuote ? "labels.messageExtra" : "labels.message"), { textarea: true, required: !isQuote })}
      {/* Only bots fill this in. Off screen and out of the tab order; screen readers skip it. */}
      <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
        <label>
          {t("honeypot")}
          <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>
      {problem && (
        <p className="measure rounded-sm border border-danger/40 bg-danger/5 p-4 text-sm font-medium text-danger" role="alert">
          {problem}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-4 pt-2">
        <button type="submit" className="btn btn-primary" disabled={sending} aria-busy={sending || undefined}>
          {isQuote ? t("common:cta.quote") : t("sendMessage")}
        </button>
        <p className="text-sm text-ink-soft">
          {ONLINE ? (
            <>
              {sending ? `${t("sending")} ` : ""}{t("privacyNote")}{" "}
              <Link to="/legal#privacy" className="underline underline-offset-4">{t("privacyLink")}</Link>
            </>
          ) : (
            t("offline")
          )}
        </p>
      </div>
    </form>
  );
}
