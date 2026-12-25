import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { categories } from "../../data/categories";
import { products } from "../../data/products";
import { spin, SPIN_FRAMES } from "../../data/media";
import { ProductVisual } from "../products/ProductVisual";
import { PriceTag } from "../products/ProductCard";
import { gsap, ScrollTrigger, useGSAP, MQ } from "../../lib/motion";
import { FrameSequence, pad3, savesData, slowNet } from "../../lib/frameSequence";
import { useT } from "../../i18n";
import "./product-turntable.css";

const featured = categories.map((c) => ({ cat: c, product: products.find((p) => p.category === c.id)! })).filter((f) => f.product);
const LAST = featured.length - 1;
/** Scroll given to each family, in viewport heights. */
const STEP = { desktop: 0.42, mobile: 0.4 };
/** When a door leaves the stage and when the next one lights up, as shares of a family's scroll. */
const LEAVE = { from: 0.76, to: 0.95 };
const ENTER = { from: -0.08, to: 0.2 };

const clamp = gsap.utils.clamp(0, 1);
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);

/**
 * One door per family on a turntable. Scrolling brings a door in from the dark, turns it
 * once around while it works, then carries the visitor past it as the next one arrives.
 * Dragging turns the door by hand.
 */
export function ProductTurntable() {
  const { t } = useT("home");
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const goTo = useRef<(i: number) => void>(() => {});

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add({ desktop: MQ.desktop, mobile: MQ.mobile }, (ctx) => {
        const { desktop } = ctx.conditions as { desktop: boolean };
        const stage = root.current!.querySelector<HTMLElement>(".spin-stage")!;
        const arrive = { k: 0 };
        const layers = gsap.utils.toArray<HTMLElement>(".spin-layer").map((el, i) => {
          const dir = spin(featured[i].cat.id, desktop && !slowNet() ? "d" : "m").dir;
          const body = el.querySelector<HTMLElement>(".spin-body")!;
          return {
            el,
            body,
            seq: new FrameSequence({
              canvas: el.querySelector("canvas")!,
              src: (k) => `${dir}/${pad3(k)}.webp`,
              count: SPIN_FRAMES,
              window: desktop ? 9 : 6,
              onFirstDraw: () => el.classList.add("has-film"),
            }),
          };
        });
        const flare = root.current!.querySelector<HTMLElement>(".spin-flare")!;
        const bar = root.current!.querySelector<HTMLElement>(".spin-bar > span")!;
        const film = !savesData();

        const head = { u: 0 };
        const hand = { turn: 0 };
        let near = false;
        let shown = 0;
        const render = () => {
          const u = head.u;
          layers.forEach(({ el, body, seq }, i) => {
            const v = u - i; // 0 to 1 while this family is on stage
            const inn = i === 0 ? 1 : clamp((v - ENTER.from) / (ENTER.to - ENTER.from));
            const out = i === LAST ? 0 : clamp((v - LEAVE.from) / (LEAVE.to - LEAVE.from));
            const on = inn > 0 && out < 1;
            el.style.visibility = on ? "visible" : "hidden";
            if (near && film && v > -1.4 && v < 1.4) seq.load();
            if (!on) return seq.rest();
            // Arrives from a distance, keeps drifting closer while it turns, then passes the camera.
            // The lights go down with it, so two doors are never mixed in one picture.
            const near0 = i === 0 ? 0.62 + 0.38 * easeOut(arrive.k) : 1;
            const scale = near0 * (0.5 + 0.5 * easeOut(inn)) * (1 + 0.07 * clamp(v)) * (1 + 1.6 * out * out);
            el.style.opacity = String(clamp(inn * 1.7) * (1 - clamp((out - 0.4) / 0.6)) * (i === 0 ? clamp(arrive.k * 1.6) : 1));
            body.style.transform = `translateZ(0) scale(${scale})`;
            const turn = (((clamp((v - ENTER.from) / (1 - ENTER.from)) + hand.turn) % 1) + 1) % 1;
            seq.seek((Math.round(turn * SPIN_FRAMES) % SPIN_FRAMES) / (SPIN_FRAMES - 1));
          });
          // A breath of warm light covers each handover.
          const edge = Math.abs(u - Math.round(u) + 0.07);
          const inside = Math.round(u) > 0 && Math.round(u) <= LAST;
          flare.style.opacity = String(inside ? clamp(1 - edge / 0.14) : 0);
          bar.style.transform = `scaleX(${clamp(u / featured.length)})`;
          const now = Math.min(LAST, Math.max(0, Math.floor(u + 0.09)));
          if (now !== shown) {
            shown = now;
            gsap.killTweensOf(hand);
            hand.turn = 0;
            setActive(now);
          }
        };

        ScrollTrigger.create({
          trigger: root.current,
          start: "top 220%",
          onEnter: () => {
            near = true;
            render();
          },
        });
        const st = ScrollTrigger.create({
          trigger: ".spin-pin",
          start: "top top",
          end: () => `+=${window.innerHeight * featured.length * (desktop ? STEP.desktop : STEP.mobile)}`,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          scrub: desktop ? 0.7 : 0.4,
          animation: gsap.to(head, { u: featured.length, ease: "none", onUpdate: render }),
        });
        goTo.current = (i) => window.scrollTo({ top: st.start + ((st.end - st.start) * (i + (i ? 0.35 : 0.02))) / featured.length });
        render();
        // The first door grows out of the dark as the section arrives.
        gsap.to(arrive, { k: 1, ease: "none", onUpdate: render, scrollTrigger: { trigger: root.current, start: "top 85%", end: "top top", scrub: true } });

        // Turn it by hand. On release it coasts on and settles facing the way the scroll left it.
        let from = 0;
        let x0 = 0;
        let lastX = 0;
        let speed = 0;
        let held = -1;
        const down = (e: PointerEvent) => {
          if (e.button || !film) return;
          held = e.pointerId;
          gsap.killTweensOf(hand);
          from = hand.turn;
          x0 = lastX = e.clientX;
          speed = 0;
          stage.setPointerCapture(held);
          stage.classList.add("is-held");
        };
        const move = (e: PointerEvent) => {
          if (e.pointerId !== held) return;
          speed = speed * 0.6 + (e.clientX - lastX) * 0.4;
          lastX = e.clientX;
          // Films turn clockwise, so a drag to the right runs them backwards.
          hand.turn = from - (e.clientX - x0) / Math.min(900, window.innerWidth * 1.1);
          render();
        };
        const up = (e: PointerEvent) => {
          if (e.pointerId !== held) return;
          held = -1;
          stage.classList.remove("is-held");
          gsap.to(hand, { turn: Math.round(hand.turn - speed / 60), duration: 1.6, ease: "power3.out", onUpdate: render });
        };
        stage.addEventListener("pointerdown", down);
        stage.addEventListener("pointermove", move);
        stage.addEventListener("pointerup", up);
        stage.addEventListener("pointercancel", up);

        return () => {
          stage.removeEventListener("pointerdown", down);
          stage.removeEventListener("pointermove", move);
          stage.removeEventListener("pointerup", up);
          stage.removeEventListener("pointercancel", up);
          gsap.killTweensOf(hand);
          layers.forEach(({ el, seq }) => {
            seq.destroy();
            el.classList.remove("has-film");
          });
        };
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className="on-night spin" aria-labelledby="products-title">
      <div className="spin-pin">
        <div className="spin-stage" aria-hidden="true">
          {featured.map(({ cat }, i) => {
            const big = spin(cat.id, "d");
            return (
              <div key={cat.id} className="spin-layer" style={{ visibility: i ? "hidden" : "visible" }}>
                <img className="spin-edge" src={big.edge} alt="" width={4} height={560} loading={i ? "lazy" : "eager"} fetchPriority="high" decoding="async" />
                <div className="spin-body">
                  <picture>
                    <source media="(max-width: 899px)" srcSet={spin(cat.id, "m").still} />
                    <img src={big.still} alt="" width={1400} height={1120} loading={i ? "lazy" : "eager"} fetchPriority="high" decoding="async" draggable={false} />
                  </picture>
                  <canvas />
                </div>
              </div>
            );
          })}
          <div className="spin-flare" />
        </div>
        <div className="spin-scrim" aria-hidden="true" />

        <div className="wrap spin-words">
          <div className="spin-head">
            <h2 id="products-title">{t("products.title")}</h2>
            <p>{t("products.lede")}</p>
          </div>
          <ul className="spin-list">
            {featured.map(({ cat, product }, i) => (
              <li key={cat.id} className={`spin-item ${i === active ? "is-active" : ""}`}>
                <Link to={`/products/${product.slug}`} className="spin-link" onFocus={(e) => e.currentTarget.matches(":focus-visible") && goTo.current(i)}>
                  <span className="spin-photo">
                    <ProductVisual product={product} sizes="(min-width: 900px) 44vw, 94vw" alt="" />
                  </span>
                  <span className="spin-name">{cat.name}</span>
                  <span className="spin-text">{cat.short}</span>
                  <span className="spin-meta">
                    <PriceTag product={product} />
                    <span className="spin-more">
                      {t("products.viewDetails")} <ArrowRight size={17} aria-hidden="true" />
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="spin-foot">
            <p className="spin-hint">{t("products.dragHint")}</p>
            <div className="spin-bar" aria-hidden="true">
              <span />
            </div>
            <Link to="/products" className="spin-all">
              {t("cta.discoverProducts")}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
