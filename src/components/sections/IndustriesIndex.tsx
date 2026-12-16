import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { industries } from "../../data/industries";
import { ScrollTrigger, gsap, useGSAP, MQ } from "../../lib/motion";
import "./sections.css";

/**
 * A big-type index with one stage. The sector in focus lights up, and its picture
 * opens from the centre outwards over the previous one, the way the leaves part.
 */
export function IndustriesIndex() {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const stack = useRef({ now: 0, z: 1 });

  const show = (i: number) => {
    const s = stack.current;
    if (i === s.now) return;
    s.now = i;
    setActive(i);
    const pic = root.current?.querySelectorAll<HTMLElement>(".ind-pic")[i];
    if (!pic) return;
    const img = pic.firstElementChild!;
    pic.style.zIndex = String(++s.z);
    gsap.killTweensOf([pic, img]);
    if (window.matchMedia(MQ.reduced).matches) {
      gsap.fromTo(pic, { clipPath: "inset(0% 0% 0% 0%)", opacity: 0 }, { opacity: 1, duration: 0.25 });
      return;
    }
    gsap.fromTo(pic, { clipPath: "inset(0% 50% 0% 50%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.95, ease: "expo.out" });
    gsap.fromTo(img, { scale: 1.12 }, { scale: 1, duration: 1.3, ease: "expo.out" });
  };

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 900px)", () => {
        gsap.utils.toArray<HTMLElement>(".ind-row").forEach((row, i) => {
          ScrollTrigger.create({ trigger: row, start: "top 52%", end: "bottom 52%", onToggle: (self) => self.isActive && show(i) });
        });
      });
      mm.add(MQ.mobile, () => {
        gsap.utils.toArray<HTMLElement>(".ind-inline").forEach((el) => {
          gsap.fromTo(el.firstElementChild, { clipPath: "inset(0% 50% 0% 50%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "power2.out", scrollTrigger: { trigger: el, start: "top 88%", end: "top 48%", scrub: 0.4 } });
        });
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
                <Link to={`/industries#${ind.id}`} onPointerEnter={(e) => e.pointerType === "mouse" && show(i)} onFocus={() => show(i)}>
                  <span className="ind-inline">
                    <img src={`${ind.image}-800.webp`} alt="" width={800} height={1000} loading="lazy" decoding="async" />
                  </span>
                  <span className="ind-name">{ind.name}</span>
                  <span className="ind-need">{ind.need}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="ind-stage" aria-hidden="true">
          {industries.map((ind, i) => (
            <div key={ind.id} className="ind-pic" style={{ zIndex: i === 0 ? 1 : 0 }}>
              <img src={`${ind.image}-1600.webp`} alt="" width={1280} height={1600} loading="lazy" decoding="async" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
