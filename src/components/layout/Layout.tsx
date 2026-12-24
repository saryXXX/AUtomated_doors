import { useLayoutEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Navbar } from "../navigation/Navbar";
import { Footer } from "./Footer";
import { CartDrawer } from "./CartDrawer";
import { ScrollTrigger } from "../../lib/motion";
import { trackView } from "../../lib/track";
import "./layout.css";

function useRouteScroll() {
  const { pathname, hash } = useLocation();
  const first = useRef(true);
  // Layout effect: runs before any child scene schedules its own scroll (the
  // home intro jumps to the hero on return visits). Skipped on first load,
  // where the browser already starts at the top.
  useLayoutEffect(() => {
    trackView();
    if (first.current) {
      first.current = false;
      if (!hash) return;
    }
    if (hash) {
      const el = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (el) {
        requestAnimationFrame(() => el.scrollIntoView({ block: "start" }));
        return;
      }
    }
    window.scrollTo(0, 0);
    // Pinned scenes measure the page; re-measure after route content mounts.
    requestAnimationFrame(() => ScrollTrigger.refresh());
  }, [pathname, hash]);
}

export function Layout() {
  useRouteScroll();
  return (
    <>
      <Navbar />
      <main id="main" tabIndex={-1} className="outline-none">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
    </>
  );
}

/** Notice for any page that shows the sample catalogue. */
export function DemoNotice({ className = "" }: { className?: string }) {
  return (
    <p className={`demo-notice ${className}`} role="note">
      <span className="font-semibold">Demo catalogue.</span> Products, specifications and prices are sample data for layout and testing, not live offers.
    </p>
  );
}

/** Standard page header for inner pages: clears the fixed nav. */
export function PageHeader({ title, intro, children }: { title: string; intro?: string; children?: React.ReactNode }) {
  return (
    <header className="wrap pt-[calc(var(--nav-h)+clamp(2.5rem,6vw,5rem))] pb-10 md:pb-14">
      <h1 className="text-display-xl max-w-[18ch]">{title}</h1>
      {intro && <p className="measure mt-5 text-lg text-ink-soft">{intro}</p>}
      {children}
    </header>
  );
}
