import { track } from "../lib/track";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartLine, QuoteRequest } from "../types";

export const COMPARE_MAX = 3;

interface ShopState {
  cart: CartLine[];
  wishlist: string[];
  compare: string[];
  quotes: QuoteRequest[];
  cartOpen: boolean;
  addToCart: (slug: string, qty?: number) => void;
  setQty: (slug: string, qty: number) => void;
  removeFromCart: (slug: string) => void;
  clearCart: () => void;
  toggleWishlist: (slug: string) => void;
  toggleCompare: (slug: string) => boolean;
  saveQuote: (q: Omit<QuoteRequest, "id" | "createdAt">) => QuoteRequest;
  setCartOpen: (open: boolean) => void;
}

const clampQty = (n: number) => Math.max(1, Math.min(99, Math.round(n) || 1));

export const useShop = create<ShopState>()(
  persist(
    (set, get) => ({
      cart: [],
      wishlist: [],
      compare: [],
      quotes: [],
      cartOpen: false,
      addToCart: (slug, qty = 1) => {
        track("cart", slug);
        set((s) => {
          const line = s.cart.find((l) => l.slug === slug);
          const cart = line
            ? s.cart.map((l) => (l.slug === slug ? { ...l, qty: clampQty(l.qty + qty) } : l))
            : [...s.cart, { slug, qty: clampQty(qty) }];
          return { cart, cartOpen: true };
        });
      },
      setQty: (slug, qty) => set((s) => ({ cart: s.cart.map((l) => (l.slug === slug ? { ...l, qty: clampQty(qty) } : l)) })),
      removeFromCart: (slug) => set((s) => ({ cart: s.cart.filter((l) => l.slug !== slug) })),
      clearCart: () => set({ cart: [] }),
      toggleWishlist: (slug) =>
        set((s) => ({ wishlist: s.wishlist.includes(slug) ? s.wishlist.filter((w) => w !== slug) : [...s.wishlist, slug] })),
      toggleCompare: (slug) => {
        const { compare } = get();
        if (compare.includes(slug)) {
          set({ compare: compare.filter((c) => c !== slug) });
          return true;
        }
        if (compare.length >= COMPARE_MAX) return false;
        set({ compare: [...compare, slug] });
        return true;
      },
      saveQuote: (q) => {
        const quote: QuoteRequest = { ...q, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
        set((s) => ({ quotes: [...s.quotes, quote] }));
        return quote;
      },
      setCartOpen: (open) => set({ cartOpen: open }),
    }),
    {
      name: "aes-shop",
      version: 1,
      partialize: (s) => ({ cart: s.cart, wishlist: s.wishlist, compare: s.compare, quotes: s.quotes }),
    },
  ),
);
