import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Check, X } from "lucide-react";
import type { Product } from "../../types";
import { categoryById } from "../../data/categories";
import { productSpin } from "../../data/media";
import { useShop } from "../../context/store";
import { gsap, MQ } from "../../lib/motion";
import { slowNet } from "../../lib/frameSequence";
import { Turntable } from "./Turntable";
import { PriceTag } from "./ProductCard";
import { ProductVisual } from "./ProductVisual";
import { useT } from "../../i18n";
import "./product-viewer.css";

/** Where the stage has to sit to look like it is still the card's picture. */
function from(stage: HTMLElement, card: HTMLElement) {
  const a = stage.getBoundingClientRect();
  const b = card.getBoundingClientRect();
  return {
    x: b.left - a.left,
    y: b.top - a.top,
    scaleX: b.width / a.width,
    scaleY: b.height / a.height,
  };
}

/**
 * The product grows out of its card into a studio, where it turns, works (doors open, the sensor
 * lights) and can be dragged round. Closing puts it back into the card it came from.
 */
export function ProductViewer({
  product,
  card,
  onClose,
}: {
  product: Product;
  card: HTMLElement;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [added, setAdded] = useState(false);
  const { t } = useT("product");
  const addToCart = useShop((s) => s.addToCart);
  const cat = categoryById[product.category];
  // The large film on wide screens, unless the connection is slow.
  const big = window.matchMedia("(min-width: 768px)").matches && !slowNet();
  const reduced = window.matchMedia(MQ.reduced).matches;
  const closing = useRef(false);

  const close = () => {
    const d = ref.current;
    if (!d || closing.current) return;
    closing.current = true;
    const stage = d.querySelector<HTMLElement>(".viewer-stage")!;
    const r = card.getBoundingClientRect();
    const seen = r.bottom > 0 && r.top < innerHeight;
    const tl = gsap.timeline({ onComplete: () => (d.close(), onClose()) });
    tl.to(d.querySelectorAll(".viewer-info > *, .viewer-close, .viewer-hint"), {
      opacity: 0,
      duration: 0.18,
      ease: "power1.out",
    });
    if (reduced || !seen) tl.to(d, { opacity: 0, duration: 0.2 }, 0);
    else
      tl.to(
        stage.querySelector(".viewer-from"),
        { opacity: 1, duration: 0.2 },
        0,
      )
        .to(d.querySelector(".viewer-info"), { opacity: 0, duration: 0.25 }, 0)
        .to(
          stage,
          { ...from(stage, card), duration: 0.5, ease: "expo.inOut" },
          0.05,
        )
        .to(d, { "--dim": 0, duration: 0.4 }, 0.1);
  };

  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    const stage = d.querySelector<HTMLElement>(".viewer-stage")!;
    const ctx = gsap.context(() => {
      if (reduced) {
        gsap.from(d, { opacity: 0, duration: 0.2 });
        gsap.set(".viewer-from", { opacity: 0 });
        return;
      }
      const tl = gsap.timeline();
      tl.from(d, { "--dim": 0, duration: 0.5, ease: "power1.out" }, 0)
        .from(
          stage,
          {
            ...from(stage, card),
            duration: 0.75,
            ease: "expo.out",
            transformOrigin: "0 0",
          },
          0,
        )
        .to(
          ".viewer-from",
          { opacity: 0, duration: 0.5, ease: "power1.inOut" },
          0.4,
        )
        .from(".viewer-info", { opacity: 0, duration: 0.35 }, 0.2)
        .from(
          ".viewer-info > *",
          {
            opacity: 0,
            y: 18,
            duration: 0.5,
            ease: "power3.out",
            stagger: 0.05,
          },
          0.28,
        )
        .from(
          ".viewer-close, .viewer-hint",
          { opacity: 0, scale: 0.95, duration: 0.3, ease: "power3.out" },
          0.5,
        );
    }, d);
    const cancel = (e: Event) => (e.preventDefault(), close());
    const outside = (e: MouseEvent) => e.target === d && close();
    d.addEventListener("cancel", cancel);
    d.addEventListener("click", outside);
    return () => {
      ctx.revert();
      d.removeEventListener("cancel", cancel);
      d.removeEventListener("click", outside);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <dialog
      ref={ref}
      className="viewer"
      aria-labelledby={`viewer-${product.slug}`}
    >
      <div
        className="viewer-stage"
        style={{
          backgroundImage: `url(${productSpin(product.slug, "d").edge})`,
        }}
      >
        <Turntable
          slug={product.slug}
          size={big ? "d" : "m"}
          auto={reduced ? 0 : 11}
          intro={1}
          label={t("viewer.turning", { name: product.name })}
        />
        <div className="viewer-from" aria-hidden="true">
          <ProductVisual product={product} sizes="40vw" alt="" eager />
        </div>
        <p className="viewer-hint">{t("viewer.hint")}</p>
      </div>
      <div className="viewer-info">
        <p className="text-sm text-ink-soft">{cat.name}</p>
        <h2
          id={`viewer-${product.slug}`}
          className="font-display text-3xl leading-[1.02] font-semibold tracking-[-0.02em] text-balance"
        >
          {product.name}
        </h2>
        <p className="text-ink-soft text-pretty">{product.summary}</p>
        <dl className="viewer-specs">
          {product.specs.slice(0, 4).map((s) => (
            <div key={s.label}>
              <dt>{s.label}</dt>
              <dd>{s.value}</dd>
            </div>
          ))}
        </dl>
        <div className="viewer-buy">
          <div className="text-xl">
            <PriceTag product={product} />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {product.purchase === "standard" ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  addToCart(product.slug);
                  setAdded(true);
                  window.setTimeout(() => setAdded(false), 1800);
                }}
              >
                {added ? (
                  <>
                    <Check size={18} aria-hidden="true" /> {t("added")}
                  </>
                ) : (
                  t("common:cta.addToCart")
                )}
              </button>
            ) : (
              <Link
                to={`/quote?product=${product.slug}`}
                className="btn btn-primary"
              >
                {t("common:cta.quote")}
              </Link>
            )}
            <Link
              to={`/products/${product.slug}`}
              className="btn-quiet text-sm font-semibold"
            >
              {t("card.viewDetails")}
            </Link>
            <span className="sr-only" aria-live="polite">
              {added ? t("addedToCart", { name: product.name }) : ""}
            </span>
          </div>
        </div>
      </div>
      <button
        type="button"
        className="viewer-close"
        aria-label={t("viewer.close")}
        onClick={close}
      >
        <X size={20} aria-hidden="true" />
      </button>
    </dialog>
  );
}
