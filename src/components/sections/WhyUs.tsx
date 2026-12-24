import { asset } from "../../lib/asset";
import { useRef } from "react";
import { gsap, useGSAP, MQ, SCRUB } from "../../lib/motion";
import { useT } from "../../i18n";
import "./sections.css";
import { whyUs, whyUsStatement } from "../../data/whyUs";

const points = whyUs;
const STATEMENT = whyUsStatement;

export function WhyUs() {
  const { t } = useT("home");
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        // The promise is read at the visitor's own pace: each word inks in under scroll.
        gsap.fromTo(".why-word", { opacity: 0.2 }, { opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: { trigger: ".why-statement", start: "top 78%", end: "bottom 45%", scrub: SCRUB } });
        gsap.fromTo(".why-pic img", { yPercent: -5 }, { yPercent: 5, ease: "none", scrollTrigger: { trigger: ".why-grid", start: "top bottom", end: "bottom top", scrub: true } });
        gsap.utils.toArray<HTMLElement>(".why-item").forEach((el) => {
          gsap.from(el.children, { autoAlpha: 0, y: 18, duration: 0.6, stagger: 0.06, ease: "power2.out", scrollTrigger: { trigger: el, start: "top 86%", once: true } });
        });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className="section bg-canvas" aria-labelledby="why-title">
      <div className="wrap">
        <h2 id="why-title" className="font-display text-xl font-semibold">
          {t("why.title")}
        </h2>
        <p className="why-statement text-display-xl">
          <span className="sr-only">{STATEMENT}</span>
          {STATEMENT.split(" ").map((w, i) => (
            <span key={i} className="why-word" aria-hidden="true">
              {w}{" "}
            </span>
          ))}
        </p>
        <div className="why-grid">
          <div className="why-pic">
            <img
              src={asset("media/sections/carriage-1200.webp")}
              alt={t("why.pictureAlt")}
              width={1200}
              height={1500}
              loading="lazy"
              decoding="async"
            />
          </div>
          <ul>
            {points.map((p) => (
              <li key={p.title} className="why-item">
                <h3>{p.title}</h3>
                <p>{p.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
