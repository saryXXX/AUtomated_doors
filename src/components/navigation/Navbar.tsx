import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown, Menu, Search, ShoppingBag, X } from "lucide-react";
import { Logo } from "../ui/Logo";
import { categories } from "../../data/categories";
import { industries } from "../../data/industries";
import { useShop } from "../../context/store";
import { useDialog } from "../../hooks/useDialog";
import { useOperatorMenu, type MenuId } from "./useOperatorMenu";
import { needs } from "../../data/solutions";
import { services } from "../../data/services";
import { company } from "../../data/company";
import { Street } from "./Street";
import { asset } from "../../lib/asset";
import "./navbar.css";

type Stop = { id: MenuId & string; to: string; label: string; end?: boolean; menu?: boolean; line: string; all?: string; items: { to: string; label: string }[] };

/** The six links are six entrances on one street, in this order (see scrollcraft/builds/home/render/street.js). */
const stops: Stop[] = [
  { id: "home", to: "/", label: "Home", end: true, line: company.description, items: [] },
  { id: "products", to: "/products", label: "Products", menu: true, line: "Door systems, operators and sensors.", all: "Discover our products", items: categories.map((c) => ({ to: `/products?category=${c.id}`, label: c.name })) },
  { id: "solutions", to: "/solutions", label: "Solutions", line: "Start from what the entrance has to do.", items: needs.map((n) => ({ to: `/solutions#${n.id}`, label: n.title })) },
  { id: "industries", to: "/industries", label: "Industries", menu: true, line: "Every building asks something different of its entrance.", all: "All industries", items: industries.map((i) => ({ to: `/industries#${i.id}`, label: i.name })) },
  { id: "about", to: "/about", label: "About us", line: "What we do, from the first survey to planned servicing.", items: services.map((v) => ({ to: `/about#${v.id}`, label: v.title })) },
  { id: "contact", to: "/contact", label: "Contact", line: "Questions about a door, a site or a service visit.", items: [{ to: "/contact", label: "Contact our experts" }, { to: "/quote", label: "Request a quote" }] },
];
const stopOf = (path: string) => Math.max(0, stops.findIndex((s) => s.to !== "/" && path.startsWith(s.to)));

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
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const count = useShop((s) => s.cart.reduce((n, l) => n + l.qty, 0));
  const setCartOpen = useShop((s) => s.setCartOpen);
  const { pathname } = useLocation();
  const navRef = useRef<HTMLElement>(null);
  const { menu, shown, setMenu, intend } = useOperatorMenu(navRef);
  const navigate = useNavigate();
  const [near, setNear] = useState(false); // the street starts downloading when the pointer first comes to the bar

  useEffect(() => {
    setMenu(null);
    setMobileOpen(false);
  }, [pathname, setMenu]);

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <header ref={navRef} onPointerEnter={(e) => e.pointerType === "mouse" && setNear(true)} onFocus={() => setNear(true)} className={`site-nav ${solid || shown ? "is-solid" : "on-dark"}`}>
        <div className="beam">
          <Logo />

          <nav aria-label="Main" className="hidden h-full min-[1140px]:block" onMouseLeave={() => intend(null)}>
            <Track menu={menu}>
              {stops.map((l) => (
                <li key={l.id} onMouseEnter={() => intend(l.id)}>
                  {l.menu ? (
                    <button
                      type="button"
                      className={`nav-link ${pathname.startsWith(l.to) ? "active" : ""}`}
                      aria-expanded={menu === l.id}
                      aria-controls="site-menu"
                      data-menu={l.id}
                      onClick={() => (menu === l.id ? (setMenu(null), navigate(l.to)) : setMenu(l.id))}
                    >
                      {l.label}
                      <ChevronDown size={15} aria-hidden="true" className={`transition-transform duration-150 ${menu === l.id ? "rotate-180" : ""}`} />
                    </button>
                  ) : (
                    <NavLink to={l.to} end={l.end} className="nav-link" data-menu={l.id} onClick={() => setMenu(null)}>
                      {l.label}
                    </NavLink>
                  )}
                </li>
              ))}
            </Track>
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
            <button type="button" className="icon-btn min-[1140px]:hidden" aria-label="Open menu" aria-expanded={mobileOpen} onClick={() => setMobileOpen(true)}>
              <Menu size={22} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div id="site-menu" className={`gate ${menu ? "is-open" : ""}`} onMouseEnter={() => menu && intend(menu)} onMouseLeave={() => intend(null)}>
          {near && <Street size="desktop" stop={menu || shown ? stops.findIndex((x) => x.id === (menu ?? shown)) : stopOf(pathname)} />}
          <div className="gate-scrim" aria-hidden="true" />
          {shown && <Room key={shown} stop={stops.find((x) => x.id === shown)!} onGo={() => setMenu(null)} />}
          <Leaves />
        </div>
      </header>

      <div className={`nav-dim ${menu ? "is-on" : ""}`} aria-hidden="true" />
      <MobileMenu open={mobileOpen} onClose={useCallback(() => setMobileOpen(false), [])} />
      <SearchDialog open={searchOpen} onClose={useCallback(() => setSearchOpen(false), [])} />
    </>
  );
}

/** The header track: a lit carriage rides to whichever link is pointed at, focused, open or current. */
function Track({ menu, children }: { menu: string | null; children: React.ReactNode }) {
  const list = useRef<HTMLUListElement>(null);
  const car = useRef<HTMLSpanElement>(null);
  const { pathname } = useLocation();
  const ride = useCallback((to?: Element | null) => {
    const el = (to ?? (menu && list.current?.querySelector(`[data-menu="${menu}"]`)) ?? list.current?.querySelector(".nav-link.active")) as HTMLElement | null;
    const c = car.current!;
    c.style.opacity = el ? "1" : "0";
    if (!el) return;
    const x = el.getBoundingClientRect().left - list.current!.getBoundingClientRect().left;
    c.style.transform = `translateX(${x + 12}px) scaleX(${(el.offsetWidth - 24) / 100})`;
  }, [menu]);
  useLayoutEffect(() => ride(), [ride, pathname]);
  useEffect(() => {
    const again = () => ride();
    void document.fonts?.ready.then(again);
    window.addEventListener("resize", again);
    return () => window.removeEventListener("resize", again);
  }, [ride]);
  return (
    <ul
      ref={list}
      className="track"
      onMouseOver={(e) => ride((e.target as Element).closest(".nav-link"))}
      onMouseLeave={() => ride()}
      onFocus={(e) => ride(e.target)}
      onBlur={() => ride()}
    >
      {children}
      <li aria-hidden="true" role="presentation" className="carriage">
        <span ref={car} />
      </li>
    </ul>
  );
}

/** Satin glass: a lobby at dusk, softened and darkened. */
const GLASS = `linear-gradient(rgb(17 20 19 / 0.55), rgb(17 20 19 / 0.72)), url(${asset("media/industries/hospitality-soft.webp")})`;

/** Two glass leaves across an opening. They part when their parent opens and meet when it closes. */
function Leaves() {
  return (
    <div className="leaves" aria-hidden="true">
      <span style={{ borderImageSource: `url(${asset("media/doors/left.webp")})`, backgroundImage: GLASS }} />
      <span style={{ borderImageSource: `url(${asset("media/doors/right.webp")})`, backgroundImage: GLASS }} />
    </div>
  );
}

/** Up and down arrows walk a menu list. */
function walk(e: React.KeyboardEvent<HTMLElement>) {
  const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
  if (!step) return;
  const items = [...e.currentTarget.querySelectorAll<HTMLElement>("a")];
  const to = items[items.indexOf(document.activeElement as HTMLElement) + step];
  if (to) {
    e.preventDefault();
    to.focus();
  }
}

function Room({ stop, onGo }: { stop: Stop; onGo: () => void }) {
  return (
    <div className="gate-room" onKeyDown={walk}>
      <p className="gate-line">{stop.line}</p>
      {stop.items.length > 0 && (
        <ul className={stop.items.length > 4 ? "is-split" : ""}>
          {stop.items.map((i) => (
            <li key={i.to}>
              <Link to={i.to} className="gate-link" onClick={onGo}>
                {i.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {stop.all && (
        <Link to={stop.to} className="gate-all" onClick={onGo}>
          {stop.all}
        </Link>
      )}
    </div>
  );
}

function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { ref, close } = useDialog(open, onClose);
  const { pathname } = useLocation();
  const here = stopOf(pathname);
  const [at, setAt] = useState(here);
  useEffect(() => setAt(here), [here, open]);
  return (
    <dialog ref={ref} className="mobile-menu on-night" aria-label="Menu">
      <div className="wrap flex h-[var(--nav-h)] items-center justify-between">
        <Logo tone="light" />
        <button type="button" className="icon-btn" aria-label="Close menu" onClick={close}>
          <X size={22} aria-hidden="true" />
        </button>
      </div>
      {open && <Street size="mobile" stop={at} onWalk={setAt} />}
      <nav aria-label="Mobile" className="wrap pt-2 pb-8">
        <ul className="mobile-list">
          {stops.map((l, i) => (
            <li key={l.to} style={{ "--i": i } as React.CSSProperties}>
              <NavLink to={l.to} end={l.end} className={`mobile-link ${i === at ? "is-near" : ""}`} onClick={close}>
                {l.label}
              </NavLink>
            </li>
          ))}
        </ul>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <Link to="/quote" className="btn btn-sage" onClick={close}>
            Request a quote
          </Link>
          <Link to="/wishlist" className="btn btn-ghost" onClick={close}>
            Wishlist
          </Link>
        </div>
      </nav>
      <Leaves />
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
