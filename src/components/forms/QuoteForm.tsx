import { useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { categories } from "../../data/categories";
import { productBySlug } from "../../data/products";
import { useShop } from "../../context/store";
import type { CartLine, QuoteRequest } from "../../types";

type Fields = Omit<QuoteRequest, "id" | "createdAt" | "items">;
type Errors = Partial<Record<keyof Fields, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Quote request (and, with variant="contact", a general message).
 * There is no backend yet: submissions are stored in this browser only, and the
 * confirmation says so. Replace `submit` with an API call when one exists.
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
  const isQuote = variant === "quote";

  const validate = (f: Fields): Errors => {
    const e: Errors = {};
    if (!f.name.trim()) e.name = "Enter your name.";
    if (!f.email.trim()) e.email = "Enter your email address.";
    else if (!EMAIL.test(f.email.trim())) e.email = "Enter an email address like name@company.com.";
    if (f.phone && !/^[+\d][\d\s().-]{5,}$/.test(f.phone.trim())) e.phone = "Enter a phone number using digits, spaces and +.";
    if (isQuote && !f.location.trim()) e.location = "Enter the installation location (city or site).";
    if (isQuote && !f.category) e.category = "Choose a product category.";
    if (isQuote && !f.requirements.trim()) e.requirements = "Describe the opening or project.";
    if (!isQuote && !f.message.trim()) e.message = "Write your message.";
    return e;
  };

  const submit = (ev: React.FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const data = new FormData(ev.currentTarget);
    const f = Object.fromEntries(["name", "company", "email", "phone", "location", "category", "requirements", "message"].map((k) => [k, String(data.get(k) ?? "")])) as Fields;
    const errs = validate(f);
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) {
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setSaved(saveQuote({ ...f, category: f.category || (isQuote ? "" : "General enquiry"), items }));
    onSaved?.(true);
  };

  if (saved) {
    return (
      <div className="grid content-start gap-5 self-start rounded-sm border border-line bg-[#fbfaf7] p-6 md:p-8" role="status" aria-live="polite">
        <h2 className="font-display text-2xl">{isQuote ? "Request saved" : "Message saved"}</h2>
        <p className="measure text-ink-soft">
          Your {isQuote ? "request" : "message"} is saved in this browser. Online sending is not connected yet, so the team has not received it. Reference{" "}
          <span className="tnum font-semibold text-ink">{saved.id.slice(0, 8).toUpperCase()}</span>.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link to="/products" className="btn btn-primary">
            Back to products
          </Link>
          <button type="button" className="btn btn-ghost" onClick={() => (setSaved(null), onSaved?.(false), onCategory?.(initialCategory))}>
            Send another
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
          {label} {!opts.required && <span className="font-normal text-ink-soft">(optional)</span>}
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
    <form ref={formRef} method="post" action="#" noValidate onSubmit={submit} className="grid gap-5" aria-label={isQuote ? "Quotation request" : "Contact form"}>
      {items.length > 0 && (
        <div className="rounded-sm border border-line bg-surface p-4">
          <p className="text-sm font-semibold">Items included from your cart</p>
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
        {field("name", "Name", { required: true, autoComplete: "name" })}
        {field("company", "Company name", { autoComplete: "organization" })}
        {field("email", "Email", { type: "email", required: true, autoComplete: "email" })}
        {field("phone", "Phone number", { type: "tel", autoComplete: "tel" })}
      </div>
      {isQuote && (
        <>
          {field("location", "Installation location", { required: true, autoComplete: "address-level2", hint: "City and type of site, for example: city centre shop." })}
          <div className="grid gap-1.5">
            <label htmlFor={`${id}-category`} className="text-sm font-semibold">
              Product category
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
              <option value="">Choose a category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
              <option value="not-sure">Not sure yet</option>
            </select>
            {errors.category && (
              <p id={`${id}-category-err`} className="text-sm font-medium text-danger">
                {errors.category}
              </p>
            )}
          </div>
          {field("requirements", "Project requirements", { required: true, textarea: true, defaultValue: initialRequirements, hint: "Opening size if known, number of doors, traffic, fire or hygiene needs, timing." })}
        </>
      )}
      {field("message", isQuote ? "Additional message" : "Message", { textarea: true, required: !isQuote })}
      <div className="flex flex-wrap items-center gap-4 pt-2">
        <button type="submit" className="btn btn-primary">
          {isQuote ? "Request a quote" : "Send message"}
        </button>
        <p className="text-sm text-ink-soft">Saved in this browser until online sending is connected.</p>
      </div>
    </form>
  );
}
