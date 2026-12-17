import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

export type MenuId = "home" | "products" | "solutions" | "industries" | "about" | "contact" | null;

/**
 * Menu state with hover intent. `shown` keeps the last menu's content in place while the
 * leaves close over it.
 */
export function useOperatorMenu(nav: RefObject<HTMLElement | null>) {
  const [menu, set] = useState<MenuId>(null);
  const [shown, setShown] = useState<MenuId>(null);
  const timer = useRef(0);

  const setMenu = useCallback((id: MenuId) => {
    window.clearTimeout(timer.current);
    set(id);
    if (id) setShown(id);
  }, []);

  /** The pointer is over a link, the panel, or neither: act once it has clearly settled there. */
  const intend = useCallback(
    (id: MenuId) => {
      if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setMenu(id), id ? 110 : 240);
    },
    [setMenu],
  );

  useEffect(() => {
    if (menu) {
      const y = window.scrollY;
      const onKey = (e: KeyboardEvent) => {
        if (e.key !== "Escape") return;
        if (document.getElementById("site-menu")?.contains(document.activeElement)) nav.current?.querySelector<HTMLElement>(`[data-menu="${menu}"]`)?.focus();
        setMenu(null);
      };
      const onDown = (e: PointerEvent) => {
        if (!nav.current?.contains(e.target as Node)) setMenu(null);
      };
      const onFocus = (e: FocusEvent) => {
        if (!nav.current?.contains(e.target as Node)) setMenu(null);
      };
      const onScroll = () => Math.abs(window.scrollY - y) > 120 && setMenu(null);
      document.addEventListener("keydown", onKey);
      document.addEventListener("pointerdown", onDown);
      document.addEventListener("focusin", onFocus);
      window.addEventListener("scroll", onScroll, { passive: true });
      return () => {
        document.removeEventListener("keydown", onKey);
        document.removeEventListener("pointerdown", onDown);
        document.removeEventListener("focusin", onFocus);
        window.removeEventListener("scroll", onScroll);
      };
    }
    // Closed: once the leaves have met, take the room down.
    const t = window.setTimeout(() => setShown(null), 450);
    return () => window.clearTimeout(t);
  }, [menu, nav, setMenu]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return { menu, shown, setMenu, intend };
}
