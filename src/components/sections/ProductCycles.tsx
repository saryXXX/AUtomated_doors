import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { categories } from "../../data/categories";
import { products } from "../../data/products";
import { cycleFilm } from "../../data/media";
import { PriceTag } from "../products/ProductCard";
import { MQ } from "../../lib/motion";
import { savesData } from "../../lib/frameSequence";
import { useT } from "../../i18n";
import "./product-cycles.css";

const featured = categories.map((c) => ({ cat: c, product: products.find((p) => p.category === c.id)! })).filter((f) => f.product);

/** Gap between doors that come into view together, so a row opens one after another. */
const STAGGER = 260;

/**
 * One door per family, each working the way that type really moves: sliding leaves part,
 * telescopic leaves stack, the hermetic leaf unseals and slides, the swing door turns, the
 * revolving door rotates, the roll door rises. A door runs its cycle when it comes into view,
 * and again on hover or keyboard focus. No pinning: the section scrolls like any other.
 */
export function ProductCycles() {
  const { t } = useT("home");
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = root.current;
    if (!section || savesData() || window.matchMedia(MQ.reduced).matches) return;
    const cards = [...section.querySelectorAll<HTMLElement>(".cycle")];
    const film = (card: Element) => card.querySelector("video")!;
    let next = 0;
    const timers = new Set<number>();

    const play = (v: HTMLVideoElement) => {
      if (!v.paused && !v.ended) return;
      v.currentTime = 0;
      // Refused in Low Power Mode and the like: the shut door stays, which is a fine picture.
      v.play().catch(() => {});
    };
    /** Doors arriving together go in turn, never all at once. */
    const queue = (v: HTMLVideoElement) => {
      const now = performance.now();
      next = Math.max(now, next + STAGGER);
      const id = window.setTimeout(() => {
        timers.delete(id);
        if (v.dataset.seen === "1") play(v);
      }, next - now);
      timers.add(id);
    };

    // Fetch a film a little before its door is on screen.
    const near = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const v = film(e.target);
          v.preload = "auto";
          near.unobserve(e.target);
        }),
      { rootMargin: "60% 60%" },
    );
    // Run the cycle once each time the door is properly in view; reset it to shut once it has gone.
    const seen = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          const v = film(e.target);
          if (e.intersectionRatio >= 0.7 && v.dataset.seen !== "1") {
            v.dataset.seen = "1";
            queue(v);
          } else if (!e.isIntersecting) {
            v.dataset.seen = "0";
            v.pause();
            if (v.currentTime) v.currentTime = 0;
          }
        }),
      { threshold: [0, 0.7] },
    );
    cards.forEach((c) => {
      near.observe(c);
      seen.observe(c);
    });

    // Hover (fine pointers only) and keyboard focus replay a door that has finished.
    const hover = window.matchMedia(MQ.finePointer);
    const again = (e: Event) => {
      if (e.type === "pointerenter" && !hover.matches) return;
      if (e.type === "focusin" && !(e.target as Element).matches(":focus-visible")) return;
      const v = film(e.currentTarget as Element);
      if (v.paused || v.ended) play(v);
    };
    cards.forEach((c) => {
      c.addEventListener("pointerenter", again);
      c.addEventListener("focusin", again);
    });

    return () => {
      near.disconnect();
      seen.disconnect();
      timers.forEach(clearTimeout);
      cards.forEach((c) => {
        c.removeEventListener("pointerenter", again);
        c.removeEventListener("focusin", again);
        film(c).pause();
      });
    };
  }, []);

  return (
    <section ref={root} className="on-night cycles" aria-labelledby="products-title">
      <div className="wrap">
        <div className="cycles-head">
          <h2 id="products-title" className="text-display-lg">
            {t("products.title")}
          </h2>
          <p>{t("products.lede")}</p>
        </div>
        <ul className="cycles-list">
          {featured.map(({ cat, product }) => {
            const f = cycleFilm(cat.id);
            return (
              <li key={cat.id} className="cycle">
                <Link to={`/products/${product.slug}`} className="cycle-link">
                  <span className="cycle-film">
                    <video muted playsInline preload="none" poster={f.poster} width={720} height={720} aria-hidden="true" tabIndex={-1} disablePictureInPicture>
                      <source src={f.mp4} type="video/mp4" />
                    </video>
                  </span>
                  <span className="cycle-name">{cat.name}</span>
                  <span className="cycle-text">{cat.short}</span>
                  <span className="cycle-meta">
                    <PriceTag product={product} />
                    <span className="cycle-more">
                      {t("products.viewDetails")} <ArrowRight size={16} aria-hidden="true" />
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <Link to="/products" className="cycles-all">
          {t("cta.discoverProducts")}
        </Link>
      </div>
    </section>
  );
}
