import { Link } from "react-router-dom";
import { PageHeader } from "../components/layout/Layout";
import { categoryById } from "../data/categories";
import { products } from "../data/products";
import { ProductVisual } from "../components/products/ProductVisual";
import { useTitle } from "../hooks/useTitle";
import type { CategoryId } from "../types";

/** Solutions by need. General engineering statements, no performance claims. */
const needs: { id: string; title: string; body: string; families: CategoryId[]; picture: string }[] = [
  { id: "accessibility", title: "Accessible entrances", body: "Touch-free opening, low-energy swing modes and clear widths so every visitor, with a wheelchair, pram or trolley, passes without effort.", families: ["sliding", "swing", "access-sensors"], picture: "swing-door-operator-set" },
  { id: "energy", title: "Energy-conscious entrances", body: "Opening only as wide and as long as traffic needs, and sealing tightly when closed, to keep conditioned air inside.", families: ["revolving", "telescopic", "operators"], picture: "three-wing-revolving-door" },
  { id: "hygiene", title: "Hygienic and controlled rooms", body: "Airtight sealing doors with cleanable surfaces and touchless activation for theatres, labs and clean rooms.", families: ["hermetic", "access-sensors"], picture: "hermetic-sliding-door" },
  { id: "security", title: "Security and access control", body: "Doors that open for the right people at the right time, integrated with badge readers, key switches and building systems.", families: ["access-sensors", "sliding", "swing"], picture: "key-switch" },
  { id: "traffic", title: "High-traffic entrances", body: "Wide clear openings and robust operators for malls, stations and airports where the door must never be the bottleneck.", families: ["telescopic", "sliding", "revolving"], picture: "telescopic-bi-parting-door" },
  { id: "retrofit", title: "Retrofit and modernisation", body: "New operators, sensors and controls for existing doors, so an entrance can be upgraded without replacing the whole system.", families: ["operators", "access-sensors"], picture: "sliding-door-operator" },
];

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
