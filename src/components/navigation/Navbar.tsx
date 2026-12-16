import { useCallback, useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown, Menu, Search, ShoppingBag, X } from "lucide-react";
import { Logo } from "../ui/Logo";
import { categories } from "../../data/categories";
import { industries } from "../../data/industries";
import { useShop } from "../../context/store";
import { useDialog } from "../../hooks/useDialog";
import "./navbar.css";

type MenuId = "products" | "industries" | null;

const links = [
  { to: "/", label: "Home", end: true },
  { to: "/products", label: "Products", menu: "products" as const },
  { to: "/solutions", label: "Solutions" },
  { to: "/industries", label: "Industries", menu: "industries" as const },
  { to: "/about", label: "About us" },
  { to: "/contact", label: "Contact" },
];

/** Transparent while a [data-nav-sentinel] is below the bar, solid afterwards. */
function useSolidNav() {
  const { pathname } = useLocation();
  const [solid, setSolid] = useState(true);
  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      const s = document.querySelector<HTMLElement>("[data-nav-sentinel]");
      setSolid(!s || s.getBoundingClientRect().top <= 80);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [pathname]);
  return solid;
}

export function Navbar() {
  const solid = useSolidNav();
  const [menu, setMenu] = useState<MenuId>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const count = useShop((s) => s.cart.reduce((n, l) => n + l.qty, 0));
  const setCartOpen = useShop((s) => s.setCartOpen);
  const { pathname } = useLocation();
  const navRef = useRef<HTMLElement>(null);
  const hoverTimer = useRef<number>(0);

  useEffect(() => {
    setMenu(null);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(null);
    const onDown = (e: PointerEvent) => {
      if (!navRef.current?.contains(e.target as Node)) setMenu(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [menu]);

  const hoverOpen = (id: MenuId) => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    window.clearTimeout(hoverTimer.current);
    setMenu(id);
  };
  const hoverClose = () => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    hoverTimer.current = window.setTimeout(() => setMenu(null), 160);
  };

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <header ref={navRef} className={`site-nav ${solid || menu ? "is-solid" : "on-dark"}`}>
        <div className="wrap flex h-[var(--nav-h)] items-center justify-between gap-6">
          <Logo />

          <nav aria-label="Main" className="hidden lg:block" onMouseLeave={hoverClose}>
            <ul className="flex items-center gap-1">
              {links.map((l) => (
                <li key={l.to} onMouseEnter={() => (l.menu ? hoverOpen(l.menu) : hoverOpen(null))}>
                  {l.menu ? (
                    <button
                      type="button"
                      className="nav-link"
                      aria-expanded={menu === l.menu}
                      aria-controls={`menu-${l.menu}`}
                      onClick={() => setMenu(menu === l.menu ? null : l.menu)}
                    >
                      {l.label}
                      <ChevronDown size={15} aria-hidden="true" className={`transition-transform duration-150 ${menu === l.menu ? "rotate-180" : ""}`} />
                    </button>
                  ) : (
                    <NavLink to={l.to} end={l.end} className="nav-link">
                      {l.label}
                    </NavLink>
                  )}
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-1">
            <button type="button" className="icon-btn" aria-label="Search products" onClick={() => setSearchOpen(true)}>
              <Search size={20} aria-hidden="true" />
            </button>
            <button type="button" className="icon-btn relative" aria-label={`Cart, ${count} item${count === 1 ? "" : "s"}`} onClick={() => setCartOpen(true)}>
              <ShoppingBag size={20} aria-hidden="true" />
              {count > 0 && <span className="cart-count tnum">{count}</span>}
            </button>
            <Link to="/quote" className="btn btn-primary ml-2 hidden min-h-10 px-4 text-sm md:inline-flex">
              Request a quote
            </Link>
            <button type="button" className="icon-btn lg:hidden" aria-label="Open menu" aria-expanded={mobileOpen} onClick={() => setMobileOpen(true)}>
              <Menu size={22} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div
          id="menu-products"
          className={`mega ${menu === "products" ? "is-open" : ""}`}
          onMouseEnter={() => hoverOpen("products")}
          onMouseLeave={hoverClose}
          hidden={menu !== "products"}
        >
          <div className="wrap grid gap-x-10 gap-y-1 py-8 md:grid-cols-[1fr_1fr_14rem]">
            <ul className="contents">
              {categories.map((c) => (
                <li key={c.id}>
                  <Link to={`/products?category=${c.id}`} className="mega-link">
                    <span className="font-display font-semibold">{c.name}</span>
                    <span className="text-sm text-ink-soft">{c.short}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="row-span-4 hidden flex-col justify-between border-l border-line pl-8 md:col-start-3 md:row-start-1 md:flex">
              <p className="text-sm text-ink-soft">Every system is configured to the opening, the traffic and the building.</p>
              <Link to="/products" className="btn-quiet font-semibold">
                View the full catalogue
              </Link>
            </div>
          </div>
        </div>

        <div
          id="menu-industries"
          className={`mega ${menu === "industries" ? "is-open" : ""}`}
          onMouseEnter={() => hoverOpen("industries")}
          onMouseLeave={hoverClose}
          hidden={menu !== "industries"}
        >
          <div className="wrap py-8">
            <ul className="grid gap-x-10 gap-y-1 md:grid-cols-3">
              {industries.map((i) => (
                <li key={i.id}>
                  <Link to={`/industries#${i.id}`} className="mega-link">
                    <span className="font-display font-semibold">{i.name}</span>
                    <span className="text-sm text-ink-soft">{i.need}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </header>

      <MobileMenu open={mobileOpen} onClose={useCallback(() => setMobileOpen(false), [])} />
      <SearchDialog open={searchOpen} onClose={useCallback(() => setSearchOpen(false), [])} />
    </>
  );
}

function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { ref, close } = useDialog(open, onClose);
  return (
    <dialog ref={ref} className="mobile-menu" aria-label="Menu">
      <div className="wrap flex h-[var(--nav-h)] items-center justify-between">
        <Logo />
        <button type="button" className="icon-btn" aria-label="Close menu" onClick={close}>
          <X size={22} aria-hidden="true" />
        </button>
      </div>
      <nav aria-label="Mobile" className="wrap pt-6 pb-10">
        <ul className="mobile-list">
          {links.map((l, i) => (
            <li key={l.to} style={{ "--i": i } as React.CSSProperties}>
              <NavLink to={l.to} end={l.end} className="mobile-link" onClick={close}>
                {l.label}
              </NavLink>
            </li>
          ))}
        </ul>
        <div className="mt-10 flex flex-col gap-3">
          <Link to="/quote" className="btn btn-primary" onClick={close}>
            Request a quote
          </Link>
          <Link to="/wishlist" className="btn btn-ghost" onClick={close}>
            Wishlist
          </Link>
        </div>
      </nav>
    </dialog>
  );
}

function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { ref, close } = useDialog(open, onClose);
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  return (
    <dialog ref={ref} className="search-dialog" aria-label="Search">
      <form
        method="dialog"
        className="wrap flex items-center gap-3 py-5"
        onSubmit={(e) => {
          e.preventDefault();
          close();
          navigate(q.trim() ? `/products?q=${encodeURIComponent(q.trim())}` : "/products");
        }}
      >
        <Search size={22} aria-hidden="true" className="shrink-0 text-ink-soft" />
        <label htmlFor="site-search" className="sr-only">
          Search products
        </label>
        <input
          id="site-search"
          type="search"
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search doors, operators, sensors"
          className="min-h-12 flex-1 bg-transparent font-display text-xl outline-none placeholder:text-ink-mute md:text-2xl"
        />
        <button type="submit" className="btn btn-primary">
          Search
        </button>
        <button type="button" className="icon-btn" aria-label="Close search" onClick={close}>
          <X size={22} aria-hidden="true" />
        </button>
      </form>
    </dialog>
  );
}
