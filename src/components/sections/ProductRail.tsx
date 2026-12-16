import { useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { categories } from "../../data/categories";
import { products } from "../../data/products";
import { ProductVisual } from "../products/ProductVisual";
import { PriceTag } from "../products/ProductCard";
import { gsap, ScrollTrigger, useGSAP, MQ, SCRUB } from "../../lib/motion";
import "./sections.css";

/** One representative product per family, travelling sideways (lateral = options). */
const featured = categories.map((c) => ({ cat: c, product: products.find((p) => p.category === c.id)! })).filter((f) => f.product);

export function ProductRail() {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add({ desktop: MQ.desktop, mobile: MQ.mobile }, (ctx) => {
        const { desktop } = ctx.conditions as { desktop: boolean };
        // Desktop moves heading and pictures together. On a phone the heading stays and the
        // pictures pass under it, so scrolling down always walks through the whole range.
        const el: HTMLElement = desktop ? track.current! : list.current!;
        const distance = () => Math.max(0, el.offsetWidth - document.documentElement.clientWidth);
        const pan = gsap.to(el, { x: () => -distance(), ease: "none" });
        const st = ScrollTrigger.create({
          trigger: root.current,
          start: "top top",
          end: () => `+=${distance() * (desktop ? 0.8 : 1)}`,
          pin: true,
          anticipatePin: 1,
          scrub: SCRUB,
          animation: pan,
          invalidateOnRefresh: true,
        });
        // Each picture drifts inside its frame as the panel crosses the screen: a window, not a card.
        gsap.utils.toArray<HTMLElement>(el.querySelectorAll(".fam")).forEach((item) => {
          gsap.fromTo(
            item.querySelector("img"),
            { xPercent: -5 },
            { xPercent: 5, ease: "none", scrollTrigger: { trigger: item, containerAnimation: pan, start: "left right", end: "right left", scrub: true } },
          );
        });
        // Keyboard: focusing a panel scrolls the page so it is in view.
        const onFocus = (e: FocusEvent) => {
          const item = (e.target as HTMLElement).closest<HTMLElement>(".fam, .fam-intro");
          if (!item) return;
          const x = gsap.utils.clamp(0, distance(), desktop ? item.offsetLeft - window.innerWidth * 0.2 : item.offsetLeft - 20);
          window.scrollTo({ top: st.start + (distance() ? (x / distance()) * (st.end - st.start) : 0) });
        };
        el.addEventListener("focusin", onFocus);
        return () => el.removeEventListener("focusin", onFocus);
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className="relative overflow-clip bg-canvas" aria-labelledby="products-title">
      <div className="fam-stage">
        <div ref={track} className="fam-track">
          <div className="fam-intro">
            <h2 id="products-title" className="text-display-xl">
              Eight families, configured to the opening.
            </h2>
            <p className="fam-lede text-lg text-ink-soft">
              From the glass entrance of a supermarket to the airtight door of an operating theatre. Systems are quoted to the site. Operators and sensors can be ordered directly.
            </p>
            <Link to="/products" className="btn btn-primary self-start">
              Discover our products <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
          <ul ref={list} className="fam-list">
          {featured.map(({ cat, product }) => (
            <li key={cat.id} className="fam">
              <Link to={`/products/${product.slug}`} className="fam-link">
                <span className="fam-media">
                  <ProductVisual product={product} sizes="(min-width: 900px) 88vh, 94vw" alt="" className="fam-img" />
                </span>
                <span className="fam-row">
                  <span className="fam-name">{cat.name}</span>
                  <PriceTag product={product} />
                </span>
                <span className="fam-text">{cat.short}</span>
              </Link>
            </li>
          ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
