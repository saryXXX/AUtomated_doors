import { asset } from "../lib/asset";
import { Link } from "react-router-dom";
import { PageHeader } from "../components/layout/Layout";
import { company } from "../data/company";
import { services } from "../data/services";
import { useTitle } from "../hooks/useTitle";
import { useT } from "../i18n";

export default function About() {
  const { t } = useT("about");
  useTitle(t("title"));
  return (
    <>
      <PageHeader title={t("title")} intro={company.description} />
      <div className="wrap pb-12 md:pb-16">
        <img src={asset("media/film/entrance-d-end.webp")} alt={t("imageAlt")} width={1920} height={1080} className="aspect-[16/9] w-full rounded-sm object-cover md:aspect-[21/9]" />
      </div>
      <div className="wrap pb-[var(--section)]">
        <ul className="grid gap-10 border-t border-line pt-10 md:grid-cols-3">
          {services.map((s) => (
            <li key={s.id} id={s.id} className="grid content-start gap-3 scroll-mt-28">
              <div className="rule-brass" />
              <h2 className="text-display-md">{s.title}</h2>
              <p className="text-ink-soft">{s.body}</p>
            </li>
          ))}
        </ul>
        <div className="mt-16 flex flex-wrap gap-3">
          <Link to="/contact" className="btn btn-primary">{t("common:cta.contactExperts")}</Link>
          <Link to="/products" className="btn btn-ghost">{t("discoverProducts")}</Link>
        </div>
      </div>
    </>
  );
}
