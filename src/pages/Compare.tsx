import { Link } from "react-router-dom";
import { PageHeader } from "../components/layout/Layout";
import { ProductVisual } from "../components/products/ProductVisual";
import { PriceTag } from "../components/products/ProductCard";
import { productBySlug } from "../data/products";
import { categoryById } from "../data/categories";
import { useShop, COMPARE_MAX } from "../context/store";
import { useTitle } from "../hooks/useTitle";

export default function Compare() {
  useTitle("Compare");
  const compare = useShop((s) => s.compare);
  const toggle = useShop((s) => s.toggleCompare);
  const items = compare.map((s) => productBySlug[s]).filter(Boolean);
  const labels = [...new Set(items.flatMap((p) => p.specs.map((s) => s.label)))];

  if (items.length < 2) {
    return (
      <PageHeader title="Compare products" intro={`Add two or three products to compare their specifications side by side (up to ${COMPARE_MAX}).`}>
        <Link to="/products" className="btn btn-primary mt-8">Choose products</Link>
      </PageHeader>
    );
  }

  return (
    <>
      <PageHeader title="Compare products" />
      <div className="wrap overflow-x-auto pb-[var(--section)]">
        <table className="w-full min-w-[40rem] border-collapse text-left">
          <caption className="sr-only">Specification comparison</caption>
          <thead>
            <tr>
              <th scope="col" className="w-48 align-bottom text-sm font-semibold text-ink-soft">Product</th>
              {items.map((p) => (
                <th key={p.slug} scope="col" className="px-4 pb-4 align-bottom font-normal">
                  <div className="mb-3 aspect-[4/3] overflow-hidden rounded-sm bg-surface"><ProductVisual product={p} sizes="320px" alt="" /></div>
                  <Link to={`/products/${p.slug}`} className="font-display text-lg font-semibold hover:underline">{p.name}</Link>
                  <button type="button" className="btn-quiet mt-1 block text-sm" onClick={() => toggle(p.slug)}>Remove</button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line border-y border-line">
            <tr>
              <th scope="row" className="py-3 pr-4 text-ink-soft font-normal">Family</th>
              {items.map((p) => <td key={p.slug} className="px-4 py-3">{categoryById[p.category].name}</td>)}
            </tr>
            <tr>
              <th scope="row" className="py-3 pr-4 text-ink-soft font-normal">Price</th>
              {items.map((p) => <td key={p.slug} className="px-4 py-3"><PriceTag product={p} /></td>)}
            </tr>
            {labels.map((label) => (
              <tr key={label}>
                <th scope="row" className="py-3 pr-4 text-ink-soft font-normal">{label}</th>
                {items.map((p) => <td key={p.slug} className="px-4 py-3">{p.specs.find((s) => s.label === label)?.value ?? <span className="text-ink-soft">Not listed</span>}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
