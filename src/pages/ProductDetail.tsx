import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Check, GitCompareArrows, Heart } from "lucide-react";
import { productBySlug, products } from "../data/products";
import { categoryById } from "../data/categories";
import { industryById } from "../data/industries";
import { DoorDrawing } from "../components/products/DoorDrawing";
import { ProductVisual } from "../components/products/ProductVisual";
import { LoopVideo, MotionPhoto } from "../components/products/ProductMedia";
import { asset } from "../lib/asset";
import { PriceTag, ProductCard } from "../components/products/ProductCard";
import { QtyStepper } from "../components/ui/QtyStepper";
import { DemoNotice } from "../components/layout/Layout";
import { useShop, COMPARE_MAX } from "../context/store";
import { useTitle } from "../hooks/useTitle";
import NotFound from "./NotFound";
import type { Product } from "../types";
import { useT } from "../i18n";

type View = { key: string; label: string; render: (thumb?: boolean, active?: boolean) => React.ReactNode };

function Gallery({ product }: { product: Product }) {
  const { t } = useT("product");
  const views: View[] = [
    ...(product.film
      ? [{
          key: "film",
          label: t("gallery.film"),
          render: (thumb = false, active = false) =>
            thumb ? <img src={asset(product.film!.poster)} alt="" className="h-full w-full object-cover" width={product.film!.width} height={product.film!.height} loading="lazy" />
              : <LoopVideo video={product.film!} active={active} label={t("gallery.filmLabel", { name: product.name })} />,
        }]
      : []),
    ...(product.photos ?? []).map((ph, i) => ({
      key: `photo-${i}`,
      label: ph.alt,
      render: (thumb = false, active = false) =>
        thumb ? <img src={asset(ph.src)} alt="" className="h-full w-full object-cover" width={ph.width ?? 1200} height={ph.height ?? 900} loading="lazy" />
          : ph.clip ? <LoopVideo video={ph.clip} active={active} label={ph.alt} />
          : <MotionPhoto photo={ph} active={active} sizes="(min-width: 1024px) 52vw, 92vw" eager={i === 0} />,
    })),
    ...(product.photos?.length ? [] : [{ key: "render", label: t("gallery.render"), render: (thumb = false) => <ProductVisual product={product} sizes={thumb ? "96px" : "(min-width: 1024px) 52vw, 92vw"} eager /> }]),
    { key: "elevation", label: t("gallery.elevation"), render: () => <DoorDrawing kind={product.drawing} title={t("gallery.elevationTitle", { name: product.name })} className="h-full w-full p-[6%]" /> },
    { key: "detail", label: t("gallery.detail"), render: () => <DoorDrawing kind={product.drawing} view="detail" title={t("gallery.detailTitle", { name: product.name })} className="h-full w-full p-[6%]" /> },
  ];
  const [active, setActive] = useState(0);
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") setActive((a) => (a + 1) % views.length);
    if (e.key === "ArrowLeft") setActive((a) => (a - 1 + views.length) % views.length);
  };
  return (
    <div className="grid content-start gap-3 self-start lg:sticky lg:top-[calc(var(--nav-h)+1.5rem)]">
      <div className="relative aspect-[4/3] overflow-hidden rounded-sm border border-line bg-surface">
        {views.map((v, i) => (
          <div key={v.key} className={`absolute inset-0 transition-[opacity,transform] duration-300 ease-[var(--ease-out-soft)] ${i === active ? "opacity-100" : "pointer-events-none scale-[0.985] opacity-0"}`} aria-hidden={i !== active}>
            {v.render(false, i === active)}
          </div>
        ))}
      </div>
      <div role="tablist" aria-label={t("gallery.views")} className="flex gap-2" onKeyDown={onKey}>
        {views.map((v, i) => (
          <button
            key={v.key}
            role="tab"
            type="button"
            aria-selected={i === active}
            tabIndex={i === active ? 0 : -1}
            aria-label={v.label}
            onClick={() => setActive(i)}
            className={`aspect-[4/3] w-24 overflow-hidden rounded-sm border bg-surface transition-colors duration-150 ${i === active ? "border-ink" : "border-line hover:border-ink-mute"}`}
          >
            <span aria-hidden="true" className="pointer-events-none block h-full w-full">{v.render(true)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export default function ProductDetail() {
  const { slug = "" } = useParams();
  const product = productBySlug[slug];
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const addToCart = useShop((s) => s.addToCart);
  const wished = useShop((s) => s.wishlist.includes(slug));
  const compared = useShop((s) => s.compare.includes(slug));
  const compareFull = useShop((s) => s.compare.length >= COMPARE_MAX);
  const toggleWishlist = useShop((s) => s.toggleWishlist);
  const toggleCompare = useShop((s) => s.toggleCompare);
  const { t } = useT("product");
  useTitle(product?.name ?? t("notFound"));

  if (!product) return <NotFound />;
  const cat = categoryById[product.category];
  const related = products.filter((p) => p.slug !== slug && (p.category === product.category || p.industries.some((i) => product.industries.includes(i)))).slice(0, 3);

  return (
    <>
      <div className="wrap pt-[calc(var(--nav-h)+2rem)]">
        <nav aria-label={t("breadcrumb")} className="text-sm text-ink-soft">
          <ol className="flex flex-wrap gap-2">
            <li>
              <Link to="/products" className="underline decoration-line underline-offset-4 hover:decoration-ink">
                {t("common:nav.products")}
              </Link>
              <span aria-hidden="true"> / </span>
            </li>
            <li>
              <Link to={`/products?category=${cat.id}`} className="underline decoration-line underline-offset-4 hover:decoration-ink">
                {cat.name}
              </Link>
              <span aria-hidden="true"> / </span>
            </li>
            <li aria-current="page" className="text-ink">
              {product.name}
            </li>
          </ol>
        </nav>
      </div>

      <div className="wrap grid gap-10 py-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-16 lg:py-12">
        <Gallery product={product} />

        <div className="grid content-start gap-6">
          <div className="grid gap-3">
            <h1 className="text-display-lg">{product.name}</h1>
            <p className="measure text-lg text-ink-soft">{product.description}</p>
          </div>

          <div className="grid gap-4 border-y border-line py-6">
            <div className="text-2xl">
              <PriceTag product={product} />
            </div>
            {product.purchase === "standard" ? (
              <div className="flex flex-wrap items-center gap-3">
                <QtyStepper value={qty} onChange={setQty} label={product.name} />
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    addToCart(product.slug, qty);
                    setAdded(true);
                    window.setTimeout(() => setAdded(false), 1800);
                  }}
                >
                  {added ? (
                    <>
                      <Check size={18} aria-hidden="true" /> {t("added")}
                    </>
                  ) : (
                    t("common:cta.addToCart")
                  )}
                </button>
                <span className="sr-only" aria-live="polite">
                  {added ? t("addedToCart", { name: product.name }) : ""}
                </span>
              </div>
            ) : (
              <div className="grid gap-3">
                <p className="text-ink-soft">{t("quoteOnly")}</p>
                <Link to={`/quote?product=${product.slug}`} className="btn btn-primary justify-self-start">
                  {t("common:cta.quote")}
                </Link>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-ghost min-h-10 px-4 text-sm" aria-pressed={wished} onClick={() => toggleWishlist(product.slug)}>
                <Heart size={16} aria-hidden="true" fill={wished ? "currentColor" : "none"} /> {wished ? t("saved") : t("saveToWishlist")}
              </button>
              <button type="button" className="btn btn-ghost min-h-10 px-4 text-sm" aria-pressed={compared} disabled={!compared && compareFull} onClick={() => toggleCompare(product.slug)}>
                <GitCompareArrows size={16} aria-hidden="true" /> {compared ? t("inComparison") : t("common:shop.compare")}
              </button>
              {compared && (
                <Link to="/compare" className="btn-quiet text-sm font-semibold">
                  {t("viewComparison")}
                </Link>
              )}
            </div>
          </div>

          <section aria-labelledby="specs-title">
            <h2 id="specs-title" className="font-display text-xl">
              {t("specs")}
            </h2>
            <dl className="mt-4 divide-y divide-line border-y border-line">
              {product.specs.map((s) => (
                <div key={s.label} className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-4 py-3">
                  <dt className="text-ink-soft">{s.label}</dt>
                  <dd>{s.value}</dd>
                </div>
              ))}
              <div className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-4 py-3">
                <dt className="text-ink-soft">{t("typicalUse")}</dt>
                <dd>{product.industries.map((i) => industryById[i].name).join(", ")}</dd>
              </div>
            </dl>
          </section>

          {product.demo && <DemoNotice />}
        </div>
      </div>

      {related.length > 0 && (
        <section className="wrap pb-[var(--section)] pt-8" aria-labelledby="related-title">
          <h2 id="related-title" className="text-display-md">
            {t("related")}
          </h2>
          <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((p) => (
              <li key={p.slug} className="flex">
                <ProductCard product={p} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
