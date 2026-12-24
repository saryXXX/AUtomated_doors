import type { Product } from "../../types";
import { productRender } from "../../data/media";
import { asset } from "../../lib/asset";
import { t } from "../../i18n";

/** The product picture used everywhere: a real photo when one exists, otherwise its studio render. */
export function ProductVisual({ product, sizes, className = "", alt, eager = false }: { product: Product; sizes: string; className?: string; alt?: string; eager?: boolean }) {
  const photo = product.photos?.[0];
  const img = photo
    ? { src: asset(photo.src), srcSet: photo.srcSet?.split(", ").map((s) => asset(s)).join(", ") }
    : productRender(product.slug);
  const focal = photo?.focal;
  return (
    <img
      {...img}
      sizes={sizes}
      alt={alt ?? photo?.alt ?? t("product:renderAlt", { name: product.name })}
      width={photo?.width ?? 1600}
      height={photo?.height ?? 1200}
      style={focal && { objectPosition: `${focal.x * 100}% ${focal.y * 100}%` }}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={`object-cover ${className || "h-full w-full"}`}
    />
  );
}
