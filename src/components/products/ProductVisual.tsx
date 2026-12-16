import type { Product } from "../../types";
import { productRender } from "../../data/media";

/** The product picture used everywhere: a real photo when one exists, otherwise its studio render. */
export function ProductVisual({ product, sizes, className = "", alt, eager = false }: { product: Product; sizes: string; className?: string; alt?: string; eager?: boolean }) {
  const photo = product.photos?.[0];
  const img = photo ? { src: photo.src, srcSet: undefined } : productRender(product.slug);
  return (
    <img
      {...img}
      sizes={sizes}
      alt={alt ?? photo?.alt ?? `${product.name}, illustrative render`}
      width={1600}
      height={1200}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={`object-cover ${className || "h-full w-full"}`}
    />
  );
}
