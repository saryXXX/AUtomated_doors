import { asset } from "../../lib/asset";
import { useRef } from "react";
import { Link } from "react-router-dom";
import { gsap, ScrollTrigger, useGSAP, MQ } from "../../lib/motion";
import { FrameSequence, pad3, savesData } from "../../lib/frameSequence";
import { FILM } from "../../data/media";
import "./sections.css";

/** The close resolves the opening: the same building, the same doors, opening once more and holding. */
export function ClosingCta() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.desktop, () => {
        const film = FILM.close.desktop;
        const seq = new FrameSequence({
          canvas: canvas.current!,
          src: (i) => `${film.dir}/${pad3(i)}.webp`,
          count: film.count,
          onFirstDraw: () => root.current?.classList.add("has-film"),
        });
        if (!savesData()) ScrollTrigger.create({ trigger: root.current, start: "top 220%", once: true, onEnter: () => seq.load() });
        const head = { t: 0 };
        gsap.to(head, { t: 1, ease: "none", onUpdate: () => seq.seek(head.t), scrollTrigger: { trigger: root.current, start: "top 60%", end: "top top", scrub: 0.8 } });
        return () => {
          seq.destroy();
          root.current?.classList.remove("has-film");
        };
      });
      mm.add(MQ.motion, () => {
        gsap.from(".close-copy > *", { autoAlpha: 0, y: 22, duration: 0.8, stagger: 0.09, ease: "power3.out", scrollTrigger: { trigger: root.current, start: "top 45%", once: true } });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className="on-night close" aria-labelledby="cta-title">
      <div className="close-film">
        <picture>
          <source media="(max-width: 899px)" srcSet={asset("media/film/close-m.webp")} />
          <img src={asset("media/film/close-d/055.webp")} alt="The same entrance seen from the side at dusk, its doors open onto the lit lobby" width={1600} height={900} loading="lazy" decoding="async" />
        </picture>
        <canvas ref={canvas} aria-hidden="true" />
      </div>
      <div className="close-scrim" aria-hidden="true" />
      <div className="wrap close-copy">
        <h2 id="cta-title" className="text-display-xl">
          Let&apos;s open new possibilities.
        </h2>
        <p>Discover the right automatic door solution for your space.</p>
        <div className="flex flex-wrap gap-3">
          <Link to="/quote" className="btn btn-sage">
            Request a quote
          </Link>
          <Link to="/contact" className="btn btn-ghost is-light">
            Contact our experts
          </Link>
        </div>
      </div>
    </section>
  );
}
