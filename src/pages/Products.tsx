import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { X } from "lucide-react";
import { products } from "../data/products";
import { categories, categoryById } from "../data/categories";
import { ProductCard } from "../components/products/ProductCard";
import { DemoNotice, PageHeader } from "../components/layout/Layout";
import { useShop } from "../context/store";
import { useTitle } from "../hooks/useTitle";
import type { CategoryId, PurchaseMode } from "../types";

type Sort = "relevance" | "name" | "price-asc" | "price-desc";

function matches(text: string, q: string) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hay = text.toLowerCase();
  return words.every((w) => hay.includes(w));
}

export default function Products() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const selected = (params.get("category")?.split(",").filter((c) => c in categoryById) ?? []) as CategoryId[];
  const mode = (params.get("buy") as PurchaseMode | null) ?? null;
  const sort = (params.get("sort") as Sort | null) ?? "relevance";
  const compareCount = useShop((s) => s.compare.length);
  useTitle(q ? `Search: ${q}` : "Products");

  const update = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };
  const toggleCategory = (id: CategoryId) => {
    const set = new Set(selected);
    if (set.has(id)) set.delete(id);
    else set.add(id);
    update("category", [...set].join(",") || null);
  };

  const list = useMemo(() => {
    let out = products.filter(
      (p) =>
        (!selected.length || selected.includes(p.category)) &&
        (!mode || p.purchase === mode) &&
        (!q || matches(`${p.name} ${p.summary} ${p.description} ${categoryById[p.category].name}`, q)),
    );
    if (sort === "name") out = [...out].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "price-asc" || sort === "price-desc") {
      const dir = sort === "price-asc" ? 1 : -1;
      out = [...out].sort((a, b) => ((a.priceMinor ?? Infinity) - (b.priceMinor ?? Infinity)) * dir || a.name.localeCompare(b.name));
    }
    return out;
  }, [q, selected, mode, sort]);

  const activeFilters = selected.length + (mode ? 1 : 0) + (q ? 1 : 0);

  return (
    <>
      <PageHeader
        title={q ? `Results for "${q}"` : "Products"}
        intro="Door systems are configured and quoted for each site. Operators, sensors and accessories can be added to the cart."
      >
        <DemoNotice className="mt-8 max-w-[62ch]" />
      </PageHeader>

      <div className="wrap grid gap-10 pb-[var(--section)] lg:grid-cols-[16rem_minmax(0,1fr)]">
        <aside aria-label="Filters" className="lg:sticky lg:top-[calc(var(--nav-h)+1.5rem)] lg:self-start">
          <form role="search" onSubmit={(e) => e.preventDefault()} className="mb-8">
            <label htmlFor="catalog-q" className="mb-2 block text-sm font-semibold">
              Search
            </label>
            <input id="catalog-q" type="search" className="field" value={q} placeholder="e.g. sensor, telescopic" onChange={(e) => update("q", e.target.value || null)} />
          </form>

          <fieldset className="mb-8">
            <legend className="mb-3 text-sm font-semibold">Product family</legend>
            <ul className="grid gap-1">
              {categories.map((c) => {
                const n = products.filter((p) => p.category === c.id).length;
                return (
                  <li key={c.id}>
                    <label className="flex min-h-10 cursor-pointer items-center gap-3 text-[0.95rem]">
                      <input type="checkbox" className="h-4 w-4" checked={selected.includes(c.id)} onChange={() => toggleCategory(c.id)} />
                      <span className="flex-1">{c.name}</span>
                      <span className="tnum text-sm text-ink-soft">{n}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </fieldset>

          <fieldset className="mb-8">
            <legend className="mb-3 text-sm font-semibold">How to buy</legend>
            {[
              [null, "All"],
              ["standard", "Order online"],
              ["quote", "Quotation only"],
            ].map(([value, label]) => (
              <label key={label} className="flex min-h-10 cursor-pointer items-center gap-3 text-[0.95rem]">
                <input type="radio" name="buy" className="h-4 w-4" checked={mode === value} onChange={() => update("buy", value)} />
                {label}
              </label>
            ))}
          </fieldset>

          {activeFilters > 0 && (
            <button type="button" className="btn-quiet text-sm font-semibold" onClick={() => setParams({}, { replace: true })}>
              Clear all filters
            </button>
          )}
        </aside>

        <section aria-labelledby="results-title">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
            <h2 id="results-title" className="text-ink-soft" aria-live="polite">
              <span className="tnum font-semibold text-ink">{list.length}</span> {list.length === 1 ? "product" : "products"}
            </h2>
            <div className="flex items-center gap-4">
              {compareCount > 0 && (
                <Link to="/compare" className="btn-quiet text-sm font-semibold">
                  Compare ({compareCount})
                </Link>
              )}
              <label className="flex items-center gap-2 text-sm">
                <span className="text-ink-soft">Sort</span>
                <select className="field min-h-10 w-auto py-1.5" value={sort} onChange={(e) => update("sort", e.target.value === "relevance" ? null : e.target.value)}>
                  <option value="relevance">Featured</option>
                  <option value="name">Name</option>
                  <option value="price-asc">Price, low to high</option>
                  <option value="price-desc">Price, high to low</option>
                </select>
              </label>
            </div>
          </div>

          {selected.length > 0 && (
            <ul className="mb-6 flex flex-wrap gap-2" aria-label="Active filters">
              {selected.map((id) => (
                <li key={id}>
                  <button type="button" onClick={() => toggleCategory(id)} className="inline-flex min-h-9 items-center gap-1.5 rounded-sm border border-line bg-surface px-3 text-sm" aria-label={`Remove filter ${categoryById[id].name}`}>
                    {categoryById[id].name} <X size={14} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {list.length ? (
            <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {list.map((p) => (
                <li key={p.slug} className="flex">
                  <ProductCard product={p} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="grid justify-items-start gap-4 py-16">
              <p className="font-display text-2xl">Nothing matches those filters.</p>
              <p className="text-ink-soft">Try fewer filters, or describe the opening in a quotation request and we will suggest a system.</p>
              <div className="flex gap-3">
                <button type="button" className="btn btn-ghost" onClick={() => setParams({}, { replace: true })}>
                  Clear filters
                </button>
                <Link to="/quote" className="btn btn-primary">
                  Request a quote
                </Link>
              </div>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
