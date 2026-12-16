import { Link } from "react-router-dom";
import { PageHeader } from "../components/layout/Layout";
import { useCartTotals } from "../components/layout/CartDrawer";
import { ProductVisual } from "../components/products/ProductVisual";
import { QtyStepper } from "../components/ui/QtyStepper";
import { useShop } from "../context/store";
import { formatPrice } from "../lib/format";
import { useTitle } from "../hooks/useTitle";

export default function Cart() {
  useTitle("Cart");
  const { lines, subtotal } = useCartTotals();
  const setQty = useShop((s) => s.setQty);
  const remove = useShop((s) => s.removeFromCart);

  if (!lines.length) {
    return (
      <PageHeader title="Your cart is empty" intro="Operators, sensors and accessories can be ordered directly. Door systems are configured by quotation.">
        <Link to="/products" className="btn btn-primary mt-8">Browse products</Link>
      </PageHeader>
    );
  }

  return (
    <>
      <PageHeader title="Cart" />
      <div className="wrap grid gap-12 pb-[var(--section)] lg:grid-cols-[minmax(0,1.5fr)_minmax(0,0.8fr)]">
        <ul className="divide-y divide-line border-y border-line">
          {lines.map(({ slug, qty, product }) => (
            <li key={slug} className="grid grid-cols-[5.5rem_1fr] gap-5 py-6 sm:grid-cols-[7rem_1fr]">
              <div className="aspect-square rounded-sm bg-surface p-2">
                <ProductVisual product={product} sizes="160px" alt="" />
              </div>
              <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-start">
                <div>
                  <Link to={`/products/${slug}`} className="font-display text-lg font-semibold hover:underline">{product.name}</Link>
                  <p className="tnum text-sm text-ink-soft">{formatPrice(product.priceMinor ?? 0)} each</p>
                </div>
                <p className="tnum font-semibold sm:text-right">{formatPrice((product.priceMinor ?? 0) * qty)}</p>
                <div className="flex items-center gap-4 sm:col-span-2">
                  <QtyStepper value={qty} onChange={(n) => setQty(slug, n)} label={product.name} />
                  <button type="button" className="btn-quiet text-sm" onClick={() => remove(slug)}>Remove</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <aside className="grid content-start gap-4 rounded-sm border border-line bg-[#fbfaf7] p-6" aria-label="Order summary">
          <div className="flex justify-between text-lg font-semibold">
            <span>Subtotal</span>
            <span className="tnum">{formatPrice(subtotal)}</span>
          </div>
          <p className="text-sm text-ink-soft">Delivery, installation and taxes are confirmed with your quotation. Online payment is not connected yet.</p>
          <Link to="/quote?from=cart" className="btn btn-primary">Request a quote for these items</Link>
          <button type="button" className="btn btn-ghost" disabled aria-describedby="checkout-note">Checkout</button>
          <p id="checkout-note" className="text-sm text-ink-soft">Checkout becomes available when payments are connected.</p>
        </aside>
      </div>
    </>
  );
}
