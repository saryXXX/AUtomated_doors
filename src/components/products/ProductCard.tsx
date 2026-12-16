import { Link } from "react-router-dom";
import { Heart, GitCompareArrows } from "lucide-react";
import type { Product } from "../../types";
import { categoryById } from "../../data/categories";
import { ProductVisual } from "./ProductVisual";
import { formatPrice } from "../../lib/format";
import { useShop, COMPARE_MAX } from "../../context/store";
import "./product-card.css";

export function PriceTag({ product }: { product: Product }) {
  if (product.purchase === "quote" || product.priceMinor == null) {
    return <span className="text-sm font-semibold text-ink-soft">Price on quotation</span>;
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

  return (
    <article className="product-card">
      <div className="product-card-media">
        <ProductVisual product={product} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 92vw" className="product-card-img h-full w-full" />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5 pt-4">
        <p className="text-sm text-ink-soft">{cat.name}</p>
        <h3 className="font-display text-xl leading-tight font-semibold tracking-[-0.015em]">
          <Link to={`/products/${product.slug}`} className="card-link">
            {product.name}
          </Link>
        </h3>
        <p className="text-[0.95rem] text-ink-soft">{product.summary}</p>
        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div className="grid gap-0.5">
            <PriceTag product={product} />
            <span className="text-sm font-semibold underline decoration-brass underline-offset-4">View details</span>
          </div>
          <div className="relative z-10 flex gap-1">
            <button
              type="button"
              className={`card-icon ${wished ? "is-on" : ""}`}
              aria-pressed={wished}
              aria-label={`${wished ? "Remove" : "Save"} ${product.name} ${wished ? "from" : "to"} wishlist`}
              onClick={() => toggleWishlist(product.slug)}
            >
              <Heart size={18} aria-hidden="true" fill={wished ? "currentColor" : "none"} />
            </button>
            <button
              type="button"
              className={`card-icon ${compared ? "is-on" : ""}`}
              aria-pressed={compared}
              disabled={!compared && compareFull}
              title={!compared && compareFull ? `Compare holds ${COMPARE_MAX} products` : undefined}
              aria-label={`${compared ? "Remove" : "Add"} ${product.name} ${compared ? "from" : "to"} comparison`}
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
