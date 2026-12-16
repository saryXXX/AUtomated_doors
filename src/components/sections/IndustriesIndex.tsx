import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { industries } from "../../data/industries";
import { ScrollTrigger, gsap, useGSAP, MQ } from "../../lib/motion";
import { DoorDrive, SlidingDoors } from "./SlidingDoors";
import "./sections.css";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * A big-type index beside one automatic door. Choosing a sector closes the leaves on the
 * current picture, the next one arrives behind the satin glass, and they open onto it.
 * On a phone every sector has its own door, which opens as you reach it and closes behind you.
 */
export function IndustriesIndex() {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const goTo = useRef<(i: number) => void>(setActive);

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

      mm.add(MQ.desktop, () => {
        const stage = root.current!.querySelector(".ind-stage")!;
        const drive = new DoorDrive(stage);
        let shown = 0;
        let wanted = 0;
        let inView = false;
        let busy = false;
        let dead = false;

        const open = () => {
          if (!inView) return;
          drive.open();
          gsap.fromTo(pics[shown].firstElementChild, { scale: 1.09 }, { scale: 1, duration: 1.5, ease: "power3.out", overwrite: true });
        };
        // Closed: change the scene behind the glass, and wait until it is really there.
        const change = async () => {
          while (shown !== wanted && !dead) {
            shown = wanted;
            drive.look(shown);
            reveal(shown);
            const img = pics[shown].firstElementChild as HTMLImageElement;
            await Promise.all([Promise.race([img.decode().catch(() => {}), wait(1500)]), wait(170)]);
          }
          busy = false;
          if (!dead) open();
        };
        goTo.current = (i) => {
          setActive(i);
          wanted = i;
          if (busy || i === shown) return;
          busy = true;
          drive.close().then(change);
        };
        follow(goTo.current);
        ScrollTrigger.create({
          // The stage is sticky, so its own measured box ends long before it leaves the screen. Its column does not.
          trigger: stage.parentElement,
          start: "top 75%",
          end: "bottom 15%",
          onToggle: (self) => {
            inView = self.isActive;
            if (busy) return;
            if (inView) open();
            else drive.close();
          },
        });
        // Have the pictures ready before anyone asks for them.
        ScrollTrigger.create({ trigger: root.current, start: "top 200%", once: true, onEnter: () => pics.forEach((p) => ((p.firstElementChild as HTMLImageElement).loading = "eager")) });
        return () => {
          dead = true;
          drive.kill();
        };
      });

      mm.add(MQ.mobile, () => {
        goTo.current = setActive;
        const drives = rows.map((row) => {
          const el = row.querySelector(".ind-inline")!;
          const drive = new DoorDrive(el);
          const img = el.querySelector(".ind-pic img");
          ScrollTrigger.create({
            trigger: el,
            start: "top 62%",
            end: "bottom 24%",
            onToggle: (self) => {
              if (!self.isActive) return void drive.close();
              drive.open();
              gsap.fromTo(img, { scale: 1.09 }, { scale: 1, duration: 1.5, ease: "power3.out", overwrite: true });
            },
          });
          return drive;
        });
        return () => drives.forEach((d) => d.kill());
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className="on-night ind" aria-labelledby="industries-title">
      <div className="wrap ind-grid">
        <div>
          <h2 id="industries-title" className="text-display-xl max-w-[12ch]">
            Solutions by industry
          </h2>
          <p className="mt-6 max-w-[34rem] text-lg text-on-night-soft">Every building asks something different of its entrance. These are the places we design for, and what each one needs.</p>
          <ul className="ind-list">
            {industries.map((ind, i) => (
              <li key={ind.id} className={`ind-row ${i === active ? "is-active" : ""}`}>
                <Link to={`/industries#${ind.id}`} onPointerEnter={(e) => e.pointerType === "mouse" && goTo.current(i)} onFocus={() => goTo.current(i)}>
                  <SlidingDoors className="ind-inline" soft={[`${ind.image}-soft.webp`]}>
                    <span className="ind-pic">
                      <img src={`${ind.image}-800.webp`} alt="" width={800} height={1000} loading="lazy" decoding="async" />
                    </span>
                  </SlidingDoors>
                  <span className="ind-name">{ind.name}</span>
                  <span className="ind-need">{ind.need}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="ind-sticky" aria-hidden="true">
          <SlidingDoors className="ind-stage" soft={industries.map((ind) => `${ind.image}-soft.webp`)}>
            {industries.map((ind, i) => (
              <span key={ind.id} className={`ind-pic ${i === 0 ? "is-on" : ""}`}>
                <img src={`${ind.image}-1600.webp`} alt="" width={1280} height={1600} loading="lazy" decoding="async" />
              </span>
            ))}
          </SlidingDoors>
        </div>
      </div>
    </section>
  );
}
