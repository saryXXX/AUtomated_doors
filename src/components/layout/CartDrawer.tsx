import { useCallback } from "react";
import { Link } from "react-router-dom";
import { X } from "lucide-react";
import { useShop } from "../../context/store";
import { productBySlug } from "../../data/products";
import { formatPrice } from "../../lib/format";
import { showPrices } from "../../data/pricing";
import { useDialog } from "../../hooks/useDialog";
import { ProductVisual } from "../products/ProductVisual";
import { QtyStepper } from "../ui/QtyStepper";
import { t } from "../../i18n";

export function useCartTotals() {
  const cart = useShop((s) => s.cart);
  const lines = cart.map((l) => ({ ...l, product: productBySlug[l.slug] })).filter((l) => l.product);
  const subtotal = lines.reduce((sum, l) => sum + (l.product.priceMinor ?? 0) * l.qty, 0);
  return { lines, subtotal };
}

export function CartDrawer() {
  const open = useShop((s) => s.cartOpen);
  const setCartOpen = useShop((s) => s.setCartOpen);
  const setQty = useShop((s) => s.setQty);
  const remove = useShop((s) => s.removeFromCart);
  const { lines, subtotal } = useCartTotals();
  const { ref, close } = useDialog(open, useCallback(() => setCartOpen(false), [setCartOpen]));

  return (
    <dialog ref={ref} className="cart-drawer" aria-labelledby="cart-title">
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 id="cart-title" className="font-display text-xl">
            {t("shop.cart")}
          </h2>
          <button type="button" className="icon-btn" aria-label={t("cart.close")} onClick={close}>
            <X size={22} aria-hidden="true" />
          </button>
        </div>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-start justify-center gap-4 px-6">
            <p className="font-display text-2xl">{t("cart.empty")}</p>
            <p className="text-ink-soft">{t("cart.emptyBody")}</p>
            <Link to="/products" className="btn btn-primary" onClick={close}>
              {t("cta.browseProducts")}
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-line overflow-y-auto px-6">
              {lines.map(({ slug, qty, product }) => (
                <li key={slug} className="grid grid-cols-[4.5rem_1fr] gap-4 py-5">
                  <div className="aspect-square rounded-sm bg-surface p-1.5">
                    <ProductVisual product={product} sizes="96px" alt="" />
                  </div>
                  <div className="grid gap-2">
                    <div className="flex justify-between gap-3">
                      <Link to={`/products/${slug}`} className="font-semibold hover:underline" onClick={close}>
                        {product.name}
                      </Link>
                      {showPrices && <span className="tnum font-semibold">{formatPrice((product.priceMinor ?? 0) * qty)}</span>}
                    </div>
                    <div className="flex items-center justify-between">
                      <QtyStepper value={qty} onChange={(n) => setQty(slug, n)} label={product.name} />
                      <button type="button" className="btn-quiet text-sm" onClick={() => remove(slug)}>
                        {t("cart.remove")}
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="grid gap-3 border-t border-line px-6 py-5">
              {showPrices && (
                <div className="flex justify-between font-semibold">
                  <span>{t("cart.subtotal")}</span>
                  <span className="tnum">{formatPrice(subtotal)}</span>
                </div>
              )}
              <p className="text-sm text-ink-soft">{t("cart.paymentNote")}</p>
              <Link to="/quote?from=cart" className="btn btn-primary" onClick={close}>
                {t("cta.quote")}
              </Link>
              <Link to="/cart" className="btn btn-ghost" onClick={close}>
                {t("cart.view")}
              </Link>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
