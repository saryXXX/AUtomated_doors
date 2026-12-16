import { useSearchParams } from "react-router-dom";
import { PageHeader } from "../components/layout/Layout";
import { QuoteForm } from "../components/forms/QuoteForm";
import { productBySlug } from "../data/products";
import { useShop } from "../context/store";
import { useTitle } from "../hooks/useTitle";

export default function Quote() {
  useTitle("Request a quote");
  const [params] = useSearchParams();
  const cart = useShop((s) => s.cart);
  const product = productBySlug[params.get("product") ?? ""];
  const fromCart = params.get("from") === "cart";
  const items = fromCart ? cart : [];

  return (
    <>
      <PageHeader title="Request a quote" intro="Tell us about the opening and the building. Automatic door systems are configured to each site, so the quotation follows a short conversation and, where needed, a survey." />
      <div className="wrap grid gap-12 pb-[var(--section)] lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)]">
        <QuoteForm
          initialCategory={product?.category ?? ""}
          initialRequirements={product ? `Interested in: ${product.name}.\n` : ""}
          items={items}
        />
        <aside className="grid content-start gap-4 lg:border-l lg:border-line lg:pl-10">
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
