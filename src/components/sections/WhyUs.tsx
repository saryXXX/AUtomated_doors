import { asset } from "../../lib/asset";
import { useRef } from "react";
import { gsap, useGSAP, MQ, SCRUB } from "../../lib/motion";
import "./sections.css";

/** Selling points from the client brief. No counters: no verified figures exist. */
const points = [
  { title: "Intelligent automation", body: "Sensors, controllers and operating modes set up for how the entrance is actually used, from rush hour to night lock." },
  { title: "High-quality components", body: "Operators, profiles and glazing chosen for constant daily cycles, not for the brochure." },
  { title: "Energy efficiency", body: "Doors that open only as wide and as long as needed, so heated or cooled air stays inside." },
  { title: "Safety and accessibility", body: "Presence sensing, safety beams and low-energy modes so every visitor passes without hesitation." },
  { title: "Professional installation", body: "Survey, fitting and commissioning by technicians who install automatic doors every day." },
  { title: "Maintenance and support", body: "Planned servicing and repair to keep the entrance moving long after handover." },
];

const STATEMENT = "An entrance opens hundreds of times a day. It has to work every time, for everyone, for years.";

export function WhyUs() {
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
          Why choose us?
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
              alt="Close view of the roller carriages, drive belt and motion sensor above bronze-framed glass leaves, illustrative render"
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
