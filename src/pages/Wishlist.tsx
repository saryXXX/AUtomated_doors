import { Link } from "react-router-dom";
import { PageHeader } from "../components/layout/Layout";
import { ProductCard } from "../components/products/ProductCard";
import { productBySlug } from "../data/products";
import { useShop } from "../context/store";
import { useTitle } from "../hooks/useTitle";
import { useT } from "../i18n";

export default function Wishlist() {
  const { t } = useT("wishlist");
  useTitle(t("common:shop.wishlist"));
  const wishlist = useShop((s) => s.wishlist);
  const items = wishlist.map((s) => productBySlug[s]).filter(Boolean);
  return (
    <>
      <PageHeader title={t("common:shop.wishlist")} intro={items.length ? t("intro") : t("empty")}>
        {!items.length && <Link to="/products" className="btn btn-primary mt-8">{t("common:cta.browseProducts")}</Link>}
      </PageHeader>
      {items.length > 0 && (
        <ul className="wrap grid gap-5 pb-[var(--section)] sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
            <li key={p.slug} className="flex"><ProductCard product={p} /></li>
          ))}
        </ul>
      )}
    </>
  );
}
