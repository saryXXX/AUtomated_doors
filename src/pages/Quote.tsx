import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Turntable } from "../components/products/Turntable";
import { categoryById } from "../data/categories";
import { PageHeader } from "../components/layout/Layout";
import { QuoteForm } from "../components/forms/QuoteForm";
import { productBySlug } from "../data/products";
import { useShop } from "../context/store";
import { useTitle } from "../hooks/useTitle";
import type { CategoryId } from "../types";

const WIDE = "(min-width: 1024px)";

/**
 * The family being asked about stands beside the form and turns to face the visitor when the choice
 * changes. When the request is saved, it turns and opens. Wide screens only: on a phone the form
 * stays light and quick.
 */
function DoorBeside({ category, open }: { category: string; open?: boolean }) {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches);
  useEffect(() => {
    const mq = window.matchMedia(WIDE);
    const on = () => setWide(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  if (!wide) return null;
  const chosen = categoryById[category as CategoryId];
  const family = chosen?.id ?? "sliding";
  return (
    <figure className="quote-door">
      <Turntable key={family} slug={family} size="m" intro={1} target={open === undefined ? undefined : open ? 0.5 : 1} label={`${chosen?.name ?? "An automatic sliding door"}, turning`} />
      <figcaption className="text-sm text-ink-soft">{chosen ? chosen.name : "Choose a category and it appears here."}</figcaption>
    </figure>
  );
}

export default function Quote() {
  useTitle("Request a quote");
  const [params] = useSearchParams();
  const cart = useShop((s) => s.cart);
  const product = productBySlug[params.get("product") ?? ""];
  const fromCart = params.get("from") === "cart";
  const items = fromCart ? cart : [];
  const [category, setCategory] = useState<string>(product?.category ?? "");
  const [open, setOpen] = useState<boolean>();

  return (
    <>
      <PageHeader title="Request a quote" intro="Tell us about the opening and the building. Automatic door systems are configured to each site, so the quotation follows a short conversation and, where needed, a survey." />
      <div className="wrap grid gap-12 pb-[var(--section)] lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)]">
        <QuoteForm
          initialCategory={product?.category ?? ""}
          initialRequirements={product ? `Interested in: ${product.name}.\n` : ""}
          items={items}
          onCategory={setCategory}
          onSaved={setOpen}
        />
        <aside className="grid content-start gap-4 lg:sticky lg:top-[calc(var(--nav-h)+1.5rem)] lg:self-start lg:border-l lg:border-line lg:pl-10">
          <DoorBeside category={category} open={open} />
          <h2 className="font-display text-xl">What happens next</h2>
          <ol className="grid gap-4 text-ink-soft">
            <li>We review the opening, traffic and requirements you describe.</li>
            <li>If needed, a technician visits to measure and check the site.</li>
            <li>You receive a quotation covering the system, installation and maintenance options.</li>
          </ol>
        </aside>
      </div>
    </>
  );
}
