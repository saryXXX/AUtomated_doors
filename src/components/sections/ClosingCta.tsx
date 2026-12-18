import { asset } from "../../lib/asset";
import { useRef } from "react";
import { Link } from "react-router-dom";
import { gsap, ScrollTrigger, useGSAP, MQ } from "../../lib/motion";
import { FrameSequence, pad3, savesData } from "../../lib/frameSequence";
import { FILM } from "../../data/media";
import "./sections.css";

/** Seconds for a full opening and a full closing. The doors keep this pace however fast the visitor scrolls. */
const OPEN_TIME = 2.8;
const CLOSE_TIME = 4;
/** Scroll distance the section holds still for, so a brisk wheel or swipe does not run past the opening. Short screens get a minimum. */
const hold = (phone: boolean) => (phone ? Math.max(window.innerHeight * 1.2, 900) : Math.max(window.innerHeight * 1.6, 1500));

/** The close resolves the opening: the same building, the same doors, opening once more and holding. */
export function ClosingCta() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      // Phones get their own upright film of the same doors, framed for a tall screen.
      mm.add({ desktop: MQ.desktop, phone: MQ.mobile }, (mctx) => {
        const { phone } = mctx.conditions as { phone: boolean };
        const film = phone ? FILM.close.mobile : FILM.close.desktop;
        const head = { t: 0 };
        let here = false;
        const run = () => {
          if (!seq.leadReady()) return;
          const to = here ? 1 : 0;
          // Frames are spaced evenly along the leaves' travel, so the easing here is the door's own.
          gsap.to(head, { t: to, duration: (0.25 + 0.75 * Math.abs(to - head.t)) * (here ? OPEN_TIME : CLOSE_TIME), ease: "sine.inOut", overwrite: true, onUpdate: () => seq.seek(head.t, true) });
        };
        const seq: FrameSequence = new FrameSequence({
          canvas: canvas.current!,
          src: (i) => `${film.dir}/${pad3(i)}.webp`,
          count: film.count,
          lead: film.count,
          onLeadReady: () => run(),
          onFirstDraw: () => root.current?.classList.add("has-film"),
        });
        if (!savesData()) ScrollTrigger.create({ trigger: root.current, start: "top 220%", once: true, onEnter: () => seq.load() });
        ScrollTrigger.create({
          trigger: root.current,
          start: "top top",
          end: () => `+=${hold(phone)}`,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        });
        ScrollTrigger.create({
          trigger: root.current,
          // The section has all but arrived: the visitor sees the doors shut, then sees them open.
          start: "top 18%",
          // Only going back up closes them. At the very end of the page they stay open.
          onEnter: () => {
            here = true;
            run();
          },
          onLeaveBack: () => {
            here = false;
            run();
          },
        });
        return () => {
          gsap.killTweensOf(head);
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
          <img src={asset("media/film/close-d/110.webp")} alt="The same entrance seen from the side at dusk, its doors open onto the lit lobby" width={1600} height={900} loading="lazy" decoding="async" />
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
