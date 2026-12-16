import { Link } from "react-router-dom";
import { PageHeader } from "../components/layout/Layout";
import { industries } from "../data/industries";
import { categoryById } from "../data/categories";
import { useTitle } from "../hooks/useTitle";

export default function Industries() {
  useTitle("Industries");
  return (
    <>
      <PageHeader title="Industries" intro="The same engineering, tuned to very different buildings." />
      <ul className="wrap pb-[var(--section)]">
        {industries.map((ind, i) => (
          <li key={ind.id} id={ind.id} className="grid scroll-mt-28 gap-8 border-t border-line py-12 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-16">
            <div className={`grid content-start gap-4 ${i % 2 ? "md:order-2" : ""}`}>
              <h2 className="text-display-lg">{ind.name}</h2>
              <p className="text-lg">{ind.need}</p>
              <p className="measure text-ink-soft">{ind.detail}</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {ind.recommended.map((c) => (
                  <li key={c}>
                    <Link to={`/products?category=${c}`} className="inline-flex min-h-10 items-center rounded-sm border border-line bg-[#fbfaf7] px-3 text-sm hover:border-ink-mute">{categoryById[c].name}</Link>
                  </li>
                ))}
              </ul>
            </div>
            <div className="aspect-[4/5] overflow-hidden rounded-sm bg-surface">
              <img
                src={`${ind.image}-800.webp`}
                srcSet={`${ind.image}-800.webp 800w, ${ind.image}-1600.webp 1280w`}
                sizes="(min-width: 768px) 46vw, 92vw"
                alt={`Automatic entrance of the kind used in ${ind.name.toLowerCase()}`}
                width={1280}
                height={1600}
                loading={i < 2 ? "eager" : "lazy"}
                className="h-full w-full object-cover"
              />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
