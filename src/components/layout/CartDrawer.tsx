import { useCallback } from "react";
import { Link } from "react-router-dom";
import { X } from "lucide-react";
import { useShop } from "../../context/store";
import { productBySlug } from "../../data/products";
import { formatPrice } from "../../lib/format";
import { useDialog } from "../../hooks/useDialog";
import { ProductVisual } from "../products/ProductVisual";
import { QtyStepper } from "../ui/QtyStepper";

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
            Cart
          </h2>
          <button type="button" className="icon-btn" aria-label="Close cart" onClick={close}>
            <X size={22} aria-hidden="true" />
          </button>
        </div>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-start justify-center gap-4 px-6">
            <p className="font-display text-2xl">Your cart is empty.</p>
            <p className="text-ink-soft">Operators, sensors and accessories can be ordered directly. Door systems are configured by quotation.</p>
            <Link to="/products" className="btn btn-primary" onClick={close}>
              Browse products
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
                      <span className="tnum font-semibold">{formatPrice((product.priceMinor ?? 0) * qty)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <QtyStepper value={qty} onChange={(n) => setQty(slug, n)} label={product.name} />
                      <button type="button" className="btn-quiet text-sm" onClick={() => remove(slug)}>
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="grid gap-3 border-t border-line px-6 py-5">
              <div className="flex justify-between font-semibold">
                <span>Subtotal</span>
                <span className="tnum">{formatPrice(subtotal)}</span>
              </div>
              <p className="text-sm text-ink-soft">Online payment is not connected yet. Send these items as a quotation request and the team will confirm price, delivery and installation.</p>
              <Link to="/quote?from=cart" className="btn btn-primary" onClick={close}>
                Request a quote for these items
              </Link>
              <Link to="/cart" className="btn btn-ghost" onClick={close}>
                View cart
              </Link>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
