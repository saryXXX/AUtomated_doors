import { Link } from "react-router-dom";
import { Logo } from "../ui/Logo";
import { company } from "../../data/company";
import { categories } from "../../data/categories";
import { t } from "../../i18n";
import { hrefIn, lang, type Lang } from "../../lib/lang";

export function Footer() {
  const year = new Date().getFullYear();
  const other: Lang = lang === "fr" ? "en" : "fr";
  const contact = [
    company.email && { label: company.email, href: `mailto:${company.email}` },
    company.phone && { label: company.phone, href: `tel:${company.phone.replace(/\s/g, "")}` },
  ].filter(Boolean) as { label: string; href: string }[];

  return (
    <footer className="on-night border-t border-line-night">
      <div className="wrap grid gap-12 py-16 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:py-20">
        <div className="grid content-start gap-5">
          <Logo tone="light" />
          <p className="measure max-w-[34ch] text-on-night-soft">{company.description}</p>
        </div>

        <nav aria-label={t("footer.label")}>
          <h2 className="label mb-4 text-brass">{t("footer.company")}</h2>
          <ul className="grid gap-2">
            {[
              ["/products", t("nav.products")],
              ["/solutions", t("nav.solutions")],
              ["/industries", t("nav.industries")],
              ["/about", t("nav.about")],
              ["/contact", t("nav.contact")],
            ].map(([to, label]) => (
              <li key={to}>
                <Link to={to} className="footer-link">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="label mb-4 text-brass">{t("nav.products")}</h2>
          <ul className="grid gap-2">
            {categories.map((c) => (
              <li key={c.id}>
                <Link to={`/products?category=${c.id}`} className="footer-link">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="label mb-4 text-brass">{t("nav.contact")}</h2>
          <ul className="grid gap-2">
            {contact.map((c) => (
              <li key={c.href}>
                <a href={c.href} className="footer-link">
                  {c.label}
                </a>
              </li>
            ))}
            {company.address && <li className="text-on-night-soft">{company.address}</li>}
            <li>
              <Link to="/quote" className="footer-link">
                {t("cta.quote")}
              </Link>
            </li>
            <li>
              <Link to="/contact" className="footer-link">
                {t("footer.sendMessage")}
              </Link>
            </li>
          </ul>
          {company.social.length > 0 && (
            <ul className="mt-6 flex gap-4">
              {company.social.map((s) => (
                <li key={s.href}>
                  <a href={s.href} className="footer-link" rel="noopener noreferrer" target="_blank">
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="wrap flex flex-col gap-3 border-t border-line-night py-6 text-sm text-on-night-soft md:flex-row md:justify-between">
        <p>
          © {year} {company.name}
        </p>
        <ul className="flex gap-6">
          <li>
            <Link to="/legal" className="footer-link">
              {t("footer.legal")}
            </Link>
          </li>
          <li>
            <Link to="/legal#privacy" className="footer-link">
              {t("footer.privacy")}
            </Link>
          </li>
          <li>
            <a href={hrefIn(other)} hrefLang={other} lang={other} aria-label={t("lang.switchLabel")} className="footer-link">
              {t("lang.switchTo")}
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
