import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { industries } from "../../data/industries";
import { ScrollTrigger, gsap, useGSAP, MQ } from "../../lib/motion";
import { DoorDrive, SlidingDoors } from "./SlidingDoors";
import "./sections.css";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Scroll given to each sector, in viewport heights: enough for one door to close and open in view. */
const STEP = { desktop: 0.9, mobile: 0.75 };

/**
 * A big-type index beside one automatic door. The section holds still while the page scrolls
 * through the sectors: the leaves close on the current picture, the next one arrives behind
 * the satin glass, and they open onto it. A move that has started is always finished.
 */
export function IndustriesIndex() {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const goTo = useRef<(i: number) => void>(setActive);
  const onFocus = useRef<(i: number) => void>((i) => goTo.current(i));

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      const rows = gsap.utils.toArray<HTMLElement>(".ind-row");
      const follow = (show: (i: number) => void) =>
        rows.forEach((row, i) => ScrollTrigger.create({ trigger: row, start: "top 52%", end: "bottom 52%", onToggle: (self) => self.isActive && show(i) }));
      const pics = gsap.utils.toArray<HTMLElement>(".ind-stage .ind-pic");
      const reveal = (i: number) => pics.forEach((p, k) => p.classList.toggle("is-on", k === i));

      mm.add("(min-width: 900px) and (prefers-reduced-motion: reduce)", () => {
        goTo.current = (i) => {
          setActive(i);
          reveal(i);
        };
        follow(goTo.current);
      });

      mm.add({ desktop: MQ.desktop, mobile: MQ.mobile }, (ctx) => {
        const { desktop } = ctx.conditions as { desktop: boolean };
        const stage = root.current!.querySelector(".ind-stage")!;
        const drive = new DoorDrive(stage);
        let shown = 0;
        let wanted = 0;
        let inView = false;
        let busy = false;
        let dead = false;

        const open = async () => {
          if (!inView) return;
          gsap.fromTo(pics[shown].firstElementChild, { scale: 1.09 }, { scale: 1, duration: 1.4, ease: "power3.out", overwrite: true });
          await drive.open();
        };
        // One full cycle at a time. If the visitor has moved on meanwhile, the next cycle goes straight to where they are.
        const cycle = async () => {
          if (busy) return;
          busy = true;
          while (shown !== wanted && !dead) {
            await drive.close();
            shown = wanted;
            drive.look(shown);
            reveal(shown);
            const img = pics[shown].firstElementChild as HTMLImageElement;
            await Promise.all([Promise.race([img.decode().catch(() => {}), wait(1500)]), wait(170)]);
            if (!dead) await open();
          }
          busy = false;
          if (!dead && !inView) drive.close();
        };
        goTo.current = (i) => {
          setActive(i);
          wanted = i;
          void cycle();
        };

        let step = 0;
        const st = ScrollTrigger.create({
          trigger: ".ind-pin",
          start: "top top",
          end: () => `+=${window.innerHeight * rows.length * (desktop ? STEP.desktop : STEP.mobile)}`,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const i = Math.min(rows.length - 1, Math.floor(self.progress * rows.length));
            if (i === step) return;
            step = i;
            goTo.current(i);
          },
        });
        // Keyboard: focusing a sector moves the page to its place in the scroll.
        onFocus.current = (i) => window.scrollTo({ top: st.start + ((st.end - st.start) * (i + 0.5)) / rows.length });
        ScrollTrigger.create({
          trigger: root.current,
          start: "top 55%",
          end: "bottom 20%",
          onToggle: (self) => {
            inView = self.isActive;
            if (busy) return;
            if (inView) void open();
            else drive.close();
          },
        });
        // Have the pictures ready before anyone asks for them.
        ScrollTrigger.create({ trigger: root.current, start: "top 200%", once: true, onEnter: () => pics.forEach((p) => ((p.firstElementChild as HTMLImageElement).loading = "eager")) });
        return () => {
          dead = true;
          onFocus.current = (i) => goTo.current(i);
          drive.kill();
        };
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className="on-night ind" aria-labelledby="industries-title">
      <div className="ind-pin">
      <div className="wrap ind-grid">
        <div className="ind-words">
          <h2 id="industries-title" className="text-display-xl max-w-[12ch]">
            Solutions by industry
          </h2>
          <p className="ind-lede mt-6 max-w-[34rem] text-lg text-on-night-soft">Every building asks something different of its entrance. These are the places we design for, and what each one needs.</p>
          <ul className="ind-list">
            {industries.map((ind, i) => (
              <li key={ind.id} className={`ind-row ${i === active ? "is-active" : ""}`}>
                <Link to={`/industries#${ind.id}`} onPointerEnter={(e) => e.pointerType === "mouse" && goTo.current(i)} onFocus={(e) => e.currentTarget.matches(":focus-visible") && onFocus.current(i)}>
                  <span className="ind-inline">
                    <img src={`${ind.image}-800.webp`} alt="" width={800} height={1000} loading="lazy" decoding="async" />
                  </span>
                  <span className="ind-name">{ind.name}</span>
                  <span className="ind-need">{ind.need}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p key={active} className="ind-caption" aria-hidden="true">
            {industries[active].need}
          </p>
        </div>
        <div className="ind-sticky" aria-hidden="true">
          <SlidingDoors className="ind-stage" soft={industries.map((ind) => `${ind.image}-soft.webp`)}>
            {industries.map((ind, i) => (
              <span key={ind.id} className={`ind-pic ${i === 0 ? "is-on" : ""}`}>
                <img src={`${ind.image}-1600.webp`} srcSet={`${ind.image}-800.webp 800w, ${ind.image}-1600.webp 1280w`} sizes="(min-width: 900px) 42vw, 60vw" alt="" width={1280} height={1600} loading="lazy" decoding="async" />
              </span>
            ))}
          </SlidingDoors>
        </div>
      </div>
      </div>
    </section>
  );
}
