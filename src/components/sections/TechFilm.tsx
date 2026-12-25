import { asset } from "../../lib/asset";
import { useRef, useState } from "react";
import { gsap, ScrollTrigger, useGSAP, MQ, SCRUB_FILM } from "../../lib/motion";
import { FrameSequence, pad3, savesData } from "../../lib/frameSequence";
import { FILM } from "../../data/media";
import { useT } from "../../i18n";
import "./sections.css";

/** Order matches the camera's stops along the opened drive unit. Stop 0 is the overview. Text: home.json tech.parts.<id>. */
const parts = ["profiles", "motor", "control", "motion", "safety", "access"] as const;

/** Share of the pin added after the last stop, so the final system is held. */
const HOLD = 0.06;

/** The cover is off: one slow move along the drive unit, resting at each system in turn. */
export function TechFilm() {
  const { t } = useT("home");
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const range = useRef({ start: 0, end: 0 });
  const [step, setStep] = useState(0);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add({ desktop: MQ.desktop, mobile: MQ.mobile }, (ctx) => {
        const { desktop } = ctx.conditions as { desktop: boolean };
        const film = desktop ? FILM.tech.desktop : FILM.tech.mobile;
        const seq = new FrameSequence({
          canvas: canvas.current!,
          src: (i) => `${film.dir}/${pad3(i)}.webp`,
          count: film.count,
          onFirstDraw: () => root.current?.classList.add("has-film"),
        });
        // Fetch only once the visitor is on the way here.
        if (!savesData()) ScrollTrigger.create({ trigger: root.current, start: "top 250%", once: true, onEnter: () => seq.load() });

        const head = { t: 0 };
        const tl = gsap.timeline({ defaults: { ease: "none" } }).to(head, {
          t: 1,
          duration: 1,
          onUpdate: () => {
            seq.seek(head.t, true);
            setStep(Math.round(head.t * parts.length));
          },
        });
        tl.to({}, { duration: HOLD });
        const st = ScrollTrigger.create({
          trigger: root.current,
          start: "top top",
          end: () => `+=${window.innerHeight * (desktop ? 2.2 : 2)}`,
          pin: ".tech-pin",
          scrub: desktop ? SCRUB_FILM.desktop : SCRUB_FILM.mobile,
          onScrubComplete: () => seq.settle(),
          animation: tl,
          invalidateOnRefresh: true,
          onRefresh: (s) => {
            range.current = { start: s.start, end: s.end };
          },
        });
        range.current = { start: st.start, end: st.end };
        return () => {
          seq.destroy();
          root.current?.classList.remove("has-film");
        };
      });
    },
    { scope: root },
  );

  const go = (i: number) => {
    const { start, end } = range.current;
    if (end > start) window.scrollTo({ top: start + ((end - start) * ((i + 1) / parts.length)) / (1 + HOLD), behavior: "smooth" });
  };

  return (
    <section ref={root} className="on-night tech" aria-labelledby="tech-title">
      <div className="tech-pin">
        <div className="tech-film" aria-hidden="true">
          <picture>
            <source media="(max-width: 899px)" srcSet={asset("media/film/tech-m/000.webp")} />
            <img src={asset("media/film/tech-d/000.webp")} alt="" width={1600} height={1000} loading="lazy" decoding="async" />
          </picture>
          <canvas ref={canvas} />
        </div>
        <div className="tech-scrim" aria-hidden="true" />
        <div className="wrap tech-copy">
          <h2 id="tech-title" className="text-display-lg">
            {t("tech.title")}
          </h2>
          <ol className="tech-list">
            {parts.map((id, i) => (
              <li key={id} className={Math.max(step, 1) === i + 1 ? "is-active" : ""}>
                <button type="button" onClick={() => go(i)} aria-current={step === i + 1 ? "step" : undefined}>
                  {t(`tech.parts.${id}.title`)}
                </button>
                <p>{t(`tech.parts.${id}.body`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
