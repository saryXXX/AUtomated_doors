import { Link } from "react-router-dom";
import { useRef, useState } from "react";
import { Heart, GitCompareArrows, Rotate3d } from "lucide-react";
import type { Product } from "../../types";
import { categoryById } from "../../data/categories";
import { ProductVisual } from "./ProductVisual";
import { formatPrice } from "../../lib/format";
import { showPrices } from "../../data/pricing";
import { useShop, COMPARE_MAX } from "../../context/store";
import { ProductViewer } from "./ProductViewer";
import { t, useT } from "../../i18n";
import "./product-card.css";

const tilts = () => matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches;

export function PriceTag({ product }: { product: Product }) {
  if (!showPrices || product.purchase === "quote" || product.priceMinor == null) {
    return <span className="text-sm font-semibold text-ink-soft">{t("common:shop.priceOnQuote")}</span>;
  }
  return <span className="tnum font-semibold">{formatPrice(product.priceMinor)}</span>;
}

export function ProductCard({ product }: { product: Product }) {
  const cat = categoryById[product.category];
  const wished = useShop((s) => s.wishlist.includes(product.slug));
  const compared = useShop((s) => s.compare.includes(product.slug));
  const compareFull = useShop((s) => s.compare.length >= COMPARE_MAX);
  const toggleWishlist = useShop((s) => s.toggleWishlist);
  const toggleCompare = useShop((s) => s.toggleCompare);
  const media = useRef<HTMLDivElement>(null);
  const [viewing, setViewing] = useState(false);
  const { t } = useT("product");

  // The card leans toward the pointer and a light follows it across the picture.
  const lean = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse" || !tilts()) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    const st = e.currentTarget.style;
    st.setProperty("--ry", `${(x - 0.5) * 7}deg`);
    st.setProperty("--rx", `${(0.5 - y) * 5}deg`);
    st.setProperty("--mx", `${x * 100}%`);
    st.setProperty("--my", `${y * 100}%`);
  };
  const settle = (e: React.PointerEvent<HTMLElement>) => {
    const st = e.currentTarget.style;
    st.setProperty("--ry", "0deg");
    st.setProperty("--rx", "0deg");
  };

  return (
    <article className="product-card" onPointerMove={lean} onPointerLeave={settle}>
      <div ref={media} className="product-card-media">
        <ProductVisual product={product} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 92vw" className="product-card-img h-full w-full" />
        <button type="button" className="card-3d" onClick={() => setViewing(true)} aria-label={t("card.view3dOf", { name: product.name })}>
          <Rotate3d size={16} aria-hidden="true" /> <span className="card-3d-label">{t("card.view3d")}</span>
        </button>
      </div>
      {viewing && <ProductViewer product={product} card={media.current!} onClose={() => setViewing(false)} />}
      <div className="card-body flex flex-1 flex-col gap-2 p-5 pt-4">
        <p className="card-cat text-sm text-ink-soft">{cat.name}</p>
        <h3 className="font-display text-xl leading-tight font-semibold tracking-[-0.015em]">
          <Link to={`/products/${product.slug}`} className="card-link">
            {product.name}
          </Link>
        </h3>
        <p className="card-summary text-[0.95rem] text-ink-soft">{product.summary}</p>
        <div className="card-foot mt-auto flex items-end justify-between gap-3 pt-4">
          <div className="grid gap-0.5">
            <PriceTag product={product} />
            <span className="card-more text-sm font-semibold underline decoration-brass underline-offset-4">{t("card.viewDetails")}</span>
          </div>
          <div className="card-actions relative z-10 flex gap-1">
            <button
              type="button"
              className={`card-icon ${wished ? "is-on" : ""}`}
              aria-pressed={wished}
              aria-label={t(wished ? "card.wishRemove" : "card.wishAdd", { name: product.name })}
              onClick={() => toggleWishlist(product.slug)}
            >
              <Heart size={18} aria-hidden="true" fill={wished ? "currentColor" : "none"} />
            </button>
            <button
              type="button"
              className={`card-icon ${compared ? "is-on" : ""}`}
              aria-pressed={compared}
              disabled={!compared && compareFull}
              title={!compared && compareFull ? t("card.compareFull", { max: COMPARE_MAX }) : undefined}
              aria-label={t(compared ? "card.compareRemove" : "card.compareAdd", { name: product.name })}
              onClick={() => toggleCompare(product.slug)}
            >
              <GitCompareArrows size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
