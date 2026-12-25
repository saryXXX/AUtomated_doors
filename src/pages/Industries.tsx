import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { PageHeader } from "../components/layout/Layout";
import { industries } from "../data/industries";
import { categoryById } from "../data/categories";
import { useTitle } from "../hooks/useTitle";
import { useT } from "../i18n";

/**
 * One row per sector: the photograph takes the larger share and is capped to the screen, the
 * text sits centred against it, and the recommended families carry their one-line description,
 * so the column holds something to read instead of white space.
 */
export default function Industries() {
  const { t } = useT("industries");
  useTitle(t("common:nav.industries"));
  return (
    <>
      <PageHeader title={t("common:nav.industries")} intro={t("intro")} />
      <ul className="wrap pb-[var(--section)]">
        {industries.map((ind, i) => (
          <li
            key={ind.id}
            id={ind.id}
            className="grid scroll-mt-28 gap-8 border-t border-line py-10 md:grid-cols-12 md:items-center md:gap-x-12 md:py-16 lg:gap-x-16"
          >
            <div className={`overflow-hidden rounded-sm bg-surface md:col-span-7 ${i % 2 ? "md:order-2" : ""}`}>
              <img
                src={`${ind.image}-800.webp`}
                srcSet={`${ind.image}-800.webp 800w, ${ind.image}-1600.webp 1280w`}
                sizes="(min-width: 768px) 56vw, 92vw"
                alt={t("alt", { name: ind.name.toLowerCase() })}
                width={1280}
                height={1600}
                loading={i < 2 ? "eager" : "lazy"}
                className="aspect-[5/4] w-full object-cover object-[50%_28%] md:aspect-auto md:h-[min(80svh,44rem)]"
              />
            </div>
            <div className="grid content-start gap-5 md:col-span-5">
              <h2 className="text-display-lg">{ind.name}</h2>
              <p className="text-xl leading-snug text-balance">{ind.need}</p>
              <p className="measure text-ink-soft">{ind.detail}</p>
              <div className="mt-3">
                <h3 className="mb-1 text-sm font-semibold text-ink-soft">{t("recommended")}</h3>
                <ul className="divide-y divide-line border-y border-line">
                  {ind.recommended.map((c) => (
                    <li key={c}>
                      <Link to={`/products?category=${c}`} className="group grid grid-cols-[1fr_auto] items-center gap-x-4 py-3">
                        <span className="font-semibold">{categoryById[c].name}</span>
                        <ArrowRight size={18} aria-hidden="true" className="row-span-2 text-ink-soft transition-transform duration-150 group-hover:translate-x-1 group-active:translate-x-0.5 motion-reduce:transform-none" />
                        <span className="text-sm text-ink-soft">{categoryById[c].short}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
