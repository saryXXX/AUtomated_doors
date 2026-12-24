import { useRef } from "react";
import { Link } from "react-router-dom";
import { gsap, useGSAP, MQ } from "../lib/motion";
import { FrameSequence, pad3, savesData } from "../lib/frameSequence";
import { FILM } from "../data/media";
import { asset } from "../lib/asset";
import { useTitle } from "../hooks/useTitle";
import "./notfound.css";

/** Frames of the entrance film in which the camera holds still while the doors part. */
const STILL_CAMERA = { d: 37, m: 31 };
/** How far each try gets, as a share of those frames. Every try gets less far. */
const TRIES = [0.42, 0.28, 0.17, 0.1];

/**
 * The page that does not exist, as the door that will not open: it senses you, starts to part,
 * catches, and closes again. Coming close to it (or tapping it) makes it try once more, a little less each time.
 */
export default function NotFound() {
  useTitle("Page not found");
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      const stage = el.querySelector<HTMLElement>(".nf-stage")!;
      const reveal = () => gsap.to(el.querySelectorAll(".nf-in"), { clipPath: "inset(0% 0% 0% 0%)", opacity: 1, duration: 0.7, ease: "power3.out", stagger: 0.06 });
      const mm = gsap.matchMedia();
      mm.add({ desktop: MQ.desktop, mobile: MQ.mobile, reduced: MQ.reduced }, (ctx) => {
        const { desktop, reduced } = ctx.conditions as { desktop: boolean; reduced: boolean };
        if (reduced || savesData()) {
          return;
        }
        // The words part from the middle, the way the leaves would. Hidden here, not in CSS, so without
        // script they are simply there.
        gsap.set(el.querySelectorAll(".nf-in"), { clipPath: "inset(0% 50% 0% 50%)", opacity: 0 });
        const size = desktop ? "d" : "m";
        const film = FILM.entrance[desktop ? "desktop" : "mobile"];
        const count = STILL_CAMERA[size];
        const door = { p: 0 };
        let tries = 0;
        let busy = false;
        let next = 0;
        const seq = new FrameSequence({
          canvas: stage.querySelector("canvas")!,
          src: (i) => `${film.dir}/${pad3(i)}.webp`,
          count,
          lead: count,
          window: count,
          onFirstDraw: () => stage.classList.add("has-film"),
          onLeadReady: () => attempt(0.5),
        });
        const draw = () => seq.seek(door.p, true);

        // One try: the operator pulls, the leaves stop short with a small knock, hold, then close softly.
        function attempt(delay = 0) {
          if (busy || performance.now() < next) return;
          busy = true;
          const reach = TRIES[Math.min(tries, TRIES.length - 1)];
          tries++;
          gsap.timeline({ delay, onUpdate: draw, onComplete: () => ((busy = false), (next = performance.now() + 1200)) })
            .to(door, { p: reach, duration: 0.75, ease: "power2.in" })
            .to(door, { p: reach * 0.86, duration: 0.09, ease: "power1.out" })
            .to(door, { p: reach * 0.97, duration: 0.12, ease: "power1.inOut" })
            .to(door, { p: reach * 0.92, duration: 0.1, ease: "power1.inOut" })
            .call(() => void (tries === 1 && reveal()))
            .to(door, { p: 0, duration: 1.25, ease: "power2.inOut" }, "+=0.55");
        }

        seq.load();
        draw();
        const near = (e: PointerEvent) => {
          const r = stage.getBoundingClientRect();
          // The doors stand in the middle of the frame: coming near the seam counts.
          if (Math.abs(e.clientX - (r.left + r.width / 2)) < r.width / 4 && e.clientY > r.top + r.height * 0.2) attempt();
        };
        const tap = () => attempt();
        stage.addEventListener(desktop ? "pointermove" : "pointerdown", desktop ? near : tap);
        // If the frames are slow, the words do not wait for the door.
        const late = gsap.delayedCall(4, reveal);
        return () => {
          late.kill();
          stage.removeEventListener(desktop ? "pointermove" : "pointerdown", desktop ? near : tap);
          seq.destroy();
          stage.classList.remove("has-film");
        };
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className="nf on-night" aria-labelledby="nf-title">
      <div className="nf-stage" role="img" aria-label="An automatic sliding door that starts to open, stops, and closes again.">
        <picture>
          <source media="(min-width: 900px)" srcSet={asset("media/film/entrance-d/000.webp")} width={1920} height={1080} />
          <img src={asset("media/film/entrance-m/000.webp")} alt="" width={900} height={1600} decoding="async" fetchPriority="high" />
        </picture>
        <canvas />
      </div>
      <div className="nf-copy">
        <p className="nf-in nf-code">Error 404</p>
        <h1 id="nf-title" className="nf-in font-display">This door does not open.</h1>
        <p className="nf-in nf-lede">The page you are looking for does not exist or has moved.</p>
        <div className="nf-in nf-actions">
          <Link to="/" className="btn btn-sage">Home page</Link>
          <Link to="/products" className="btn btn-ghost is-light">Browse products</Link>
        </div>
      </div>
    </section>
  );
}
