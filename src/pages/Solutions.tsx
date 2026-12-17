import { Link } from "react-router-dom";
import { PageHeader } from "../components/layout/Layout";
import { categoryById } from "../data/categories";
import { products } from "../data/products";
import { ProductVisual } from "../components/products/ProductVisual";
import { useTitle } from "../hooks/useTitle";
import { needs } from "../data/solutions";

export default function Solutions() {
  useTitle("Solutions");
  return (
    <>
      <PageHeader title="Solutions" intro="Start from what the entrance has to do. Each need points to the door families that answer it." />
      <div className="wrap pb-[var(--section)]">
        <ul className="grid gap-x-12 gap-y-14 md:grid-cols-2">
          {needs.map((n) => (
            <li key={n.id} id={n.id} className="grid content-start gap-4 scroll-mt-28">
              <div className="mb-2 aspect-[4/3] overflow-hidden rounded-sm bg-surface">
                <ProductVisual product={products.find((p) => p.slug === n.picture)!} sizes="(min-width: 768px) 46vw, 92vw" />
              </div>
              <h2 className="text-display-md">{n.title}</h2>
              <p className="measure text-ink-soft">{n.body}</p>
              <ul className="flex flex-wrap gap-2">
                {n.families.map((f) => (
                  <li key={f}>
                    <Link to={`/products?category=${f}`} className="inline-flex min-h-10 items-center rounded-sm border border-line bg-[#fbfaf7] px-3 text-sm hover:border-ink-mute">
                      {categoryById[f].name}
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        <div className="mt-14 flex flex-wrap items-center gap-4">
          <p className="text-lg">Not sure which fits?</p>
          <Link to="/quote" className="btn btn-primary">Request a quote</Link>
        </div>
      </div>
    </>
  );
}
