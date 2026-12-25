import { asset } from "../../lib/asset";
import { useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { gsap, ScrollTrigger, useGSAP, MQ, EASE_OPERATOR, SCRUB_FILM } from "../../lib/motion";
import { FrameSequence, pad3, savesData, slowNet, whenEngaged } from "../../lib/frameSequence";
import { FILM } from "../../data/media";
import { useT } from "../../i18n";
import "./door-intro.css";

const SEEN_KEY = "aes-intro-seen";
/** Share of the pinned scroll spent on the film. The rest belongs to the headline. */
const FILM_END = 0.84;
/** How far into the film the leaves part when the sensor notices the pointer, in frames. */
const NOTICE_FRAMES = 25;

/**
 * Signature experience (BRIEF.md: peak). One continuous camera move through a real
 * bi-parting entrance: path-traced offline, scrubbed here by scroll. The doors lead,
 * the camera follows them in, and it comes to rest in the lobby that holds the headline.
 * Before any scroll the doors behave like doors: come near and the leaves start to part.
 */
export function DoorIntro() {
  const { t } = useT("home");
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const endRef = useRef(0);

  useGSAP(
    (_ctx, contextSafe) => {
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();

      // Reduced motion: the arrived composition, complete and still.
      mm.add(MQ.reduced, () => {
        root.current?.classList.add("is-static");
        return () => {
          root.current?.classList.remove("is-static");
        };
      });

      mm.add({ portrait: "(max-aspect-ratio: 9/10) and (prefers-reduced-motion: no-preference)", landscape: "(min-aspect-ratio: 9/10) and (prefers-reduced-motion: no-preference)", fine: MQ.finePointer }, (mctx) => {
        const { portrait, fine } = mctx.conditions as { portrait: boolean; fine: boolean };
        if (!portrait && !mctx.conditions!.landscape) return;
        const returning = !!sessionStorage.getItem(SEEN_KEY) && !window.location.hash;
        const film = portrait ? FILM.entrance.mobile : FILM.entrance.desktop;
        const [openStill, endStill] = [q(".still-open")[0], q(".still-end")[0]] as HTMLElement[];

        let sense: (() => void) | undefined;
        const seq = new FrameSequence({
          canvas: canvas.current!,
          src: (i) => `${film.dir}/${pad3(i)}.webp`,
          count: film.count,
          window: portrait ? 8 : 12,
          lead: fine ? NOTICE_FRAMES + 1 : 0,
          onLeadReady: () => sense?.(),
          onFirstDraw: () => root.current?.classList.add("has-film"),
        });

        // One playhead, two drivers: scroll, and the sensor noticing the pointer.
        const head = { scroll: 0, notice: 0 };
        const render = () => {
          const t = Math.max(head.scroll, head.notice);
          // Neighbouring frames are mixed, so the walk runs at the screen's rate, not the film's.
          seq.seek(t, true);
          // The high-resolution stills sit exactly over the first and last frames.
          const ready = root.current?.classList.contains("has-film");
          openStill.style.opacity = !ready && t < 0.6 ? "1" : String(gsap.utils.clamp(0, 1, 1 - t / 0.012));
          endStill.style.opacity = !ready && t >= 0.6 ? "1" : String(gsap.utils.clamp(0, 1, (t - 0.975) / 0.02));
        };

        if (!savesData()) {
          // Let the opening still win the network first. On a phone or a slow connection the
          // film then waits for the visitor's first move (or a moment of rest), so it never
          // competes with the rest of the page.
          const start = () => (portrait || slowNet() ? whenEngaged(2500).then(() => seq.load()) : seq.load());
          if (document.readyState === "complete") start();
          else window.addEventListener("load", start, { once: true });
        }

        // Arrival: the building comes up out of the dark, then the words. The headline and the
        // actions are readable on the first frame; the film is what scrolling adds.
        if (!returning && window.scrollY < 8) {
          gsap
            .timeline()
            .fromTo(q(".intro-veil"), { opacity: 1 }, { opacity: 0, duration: 1.2, ease: "power2.inOut" }, 0)
            .fromTo(q(".intro-film"), { scale: 1.045 }, { scale: 1, duration: 2.2, ease: "power3.out" }, 0)
            .from(q(".hero-line > span"), { yPercent: 108, duration: 0.9, stagger: 0.06, ease: "expo.out" }, 0.35)
            .from(q(".hero-copy > p, .hero-ctas > *"), { autoAlpha: 0, y: 14, duration: 0.6, stagger: 0.05, ease: "power2.out" }, 0.6);
        } else gsap.set(q(".intro-veil"), { opacity: 0 });

        // The copy steps aside while the camera walks in, then comes back in the lobby. Its return
        // tweens must not render at progress 0, or they would hide the opening copy.
        const back = { immediateRender: false };
        const tl = gsap
          .timeline({ defaults: { ease: "none" }, onUpdate: render })
          .to(q(".hero-copy"), { autoAlpha: 0, y: -14, duration: 0.07, ease: "power1.in" }, 0.015)
          .to(q(".hero-scrim"), { opacity: 0, duration: 0.08, ease: "power1.in" }, 0.015)
          // Once out of sight, the copy is reset to where its return starts.
          .set(q(".hero-line > span"), { yPercent: 108 }, 0.09)
          .set(q(".hero-copy > p, .hero-ctas > *"), { autoAlpha: 0 }, 0.09)
          .to(head, { scroll: 1, duration: FILM_END }, 0.015)
          .to(q(".hero-scrim"), { opacity: 1, duration: 0.2, ease: "power1.inOut" }, 0.6)
          .set(q(".hero-copy"), { autoAlpha: 1, y: 0 }, 0.66)
          .fromTo(q(".hero-line > span"), { yPercent: 108 }, { yPercent: 0, duration: 0.15, stagger: 0.04, ease: "power3.out", ...back }, 0.67)
          .fromTo(q(".hero-copy > p"), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.11, ease: "power2.out", ...back }, 0.76)
          .fromTo(q(".hero-ctas > a"), { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.09, stagger: 0.03, ease: "power2.out", ...back }, 0.8)
          .to({}, { duration: 0.06 }, 0.94);

        const st = ScrollTrigger.create({
          trigger: root.current,
          start: "top top",
          end: () => `+=${window.innerHeight * (portrait ? 2.8 : 3.4)}`,
          pin: q(".intro-stage")[0],
          anticipatePin: 1,
          // The camera has mass: it eases after the wheel and glides to a stop.
          scrub: portrait ? SCRUB_FILM.mobile : SCRUB_FILM.desktop,
          // At rest the picture is one sharp frame, never two mixed.
          onScrubComplete: () => head.notice <= head.scroll && seq.settle(),
          animation: tl,
          invalidateOnRefresh: true,
          onRefresh: (self) => {
            endRef.current = self.end;
          },
          onUpdate: (self) => {
            if (self.progress > 0.97) sessionStorage.setItem(SEEN_KEY, "1");
          },
        });
        endRef.current = st.end;
        render();

        // Seen this session: arrive in the lobby instead of replaying.
        // ScrollTrigger restores scroll on window load, so jump only after that.
        if (returning) {
          const jump = () =>
            requestAnimationFrame(() => {
              if (window.scrollY > 8) return;
              window.scrollTo({ top: st.end, behavior: "instant" as ScrollBehavior });
              tl.progress(1);
            });
          if (document.readyState === "complete") jump();
          else window.addEventListener("load", () => requestAnimationFrame(jump), { once: true });
        }

        // Signature move: the entrance notices you. Approach and the leaves begin to part; leave and they close.
        let off = () => {};
        if (fine && root.current) {
          const el = root.current;
          let near = false;
          const set = contextSafe!((on: boolean) => {
            if (on === near) return;
            near = on;
            gsap.killTweensOf(head, "notice");
            gsap.to(head, { notice: on ? NOTICE_FRAMES / (film.count - 1) : 0, duration: on ? 1.5 : 1.8, ease: on ? EASE_OPERATOR : "power1.inOut", onUpdate: render });
          });
          let last: PointerEvent | undefined;
          const onMove = (e: PointerEvent) => {
            last = e;
            // Wait for every frame of the move: starting early would make the leaves jump.
            if (!seq.leadReady()) return;
            if (st.progress > 0.2) return set(false);
            const dx = Math.abs(e.clientX / window.innerWidth - 0.5);
            const y = e.clientY / window.innerHeight;
            set(near ? dx < 0.3 && y > 0.24 && y < 0.92 : dx < 0.2 && y > 0.32 && y < 0.86);
          };
          sense = () => last && onMove(last);
          const onLeave = () => {
            last = undefined;
            set(false);
          };
          el.addEventListener("pointermove", onMove);
          el.addEventListener("pointerleave", onLeave);
          off = () => {
            el.removeEventListener("pointermove", onMove);
            el.removeEventListener("pointerleave", onLeave);
          };
        }

        return () => {
          off();
          seq.destroy();
          root.current?.classList.remove("has-film");
        };
      });
    },
    { scope: root },
  );

  // Skipping plays the same shot, fast, through native smooth scroll: never a cut.
  const skip = () => {
    sessionStorage.setItem(SEEN_KEY, "1");
    const reduce = window.matchMedia(MQ.reduced).matches;
    window.scrollTo({ top: endRef.current || window.innerHeight * 3.4, behavior: reduce ? "auto" : "smooth" });
    window.setTimeout(() => titleRef.current?.focus({ preventScroll: true }), reduce ? 0 : 1100);
  };

  return (
    <section ref={root} className="intro" aria-labelledby="hero-title">
      <div className="intro-stage">
        <div className="intro-film">
          <canvas ref={canvas} aria-hidden="true" />
          <picture>
            <source media="(max-aspect-ratio: 9/10)" srcSet={asset("media/film/entrance-m-open.avif")} type="image/avif" />
            <source srcSet={`${asset("media/film/entrance-d-open-1920.avif")} 1920w, ${asset("media/film/entrance-d-open-2880.avif")} 2880w`} sizes="max(100vw, 178vh)" type="image/avif" />
            <img className="still-open" src={asset("media/film/entrance-d-open.webp")} alt={t("hero.stillAlt")} width={2880} height={1620} fetchPriority="high" />
          </picture>
          <picture>
            <source media="(max-aspect-ratio: 9/10)" srcSet={asset("media/film/entrance-m-end.avif")} type="image/avif" />
            <source srcSet={`${asset("media/film/entrance-d-end-1920.avif")} 1920w, ${asset("media/film/entrance-d-end-2880.avif")} 2880w`} sizes="max(100vw, 178vh)" type="image/avif" />
            <img className="still-end" src={asset("media/film/entrance-d-end.webp")} alt="" width={2880} height={1620} decoding="async" />
          </picture>
        </div>

        <div className="hero-scrim" aria-hidden="true" />
        <div className="hero-copy wrap">
          <h1 id="hero-title" ref={titleRef} tabIndex={-1} className="text-display-2xl max-[899px]:text-[clamp(2.4rem,12vw,4rem)]">
            <span className="hero-line">
              <span>{t("hero.line1")}</span>
            </span>{" "}
            <span className="hero-line">
              <span>{t("hero.line2")}</span>
            </span>
          </h1>
          <p>{t("hero.lede")}</p>
          <div className="hero-ctas">
            <Link to="/solutions" className="btn btn-sage">
              {t("cta.exploreSolutions")} <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link to="/products" className="btn btn-ghost is-light">
              {t("cta.discoverProducts")}
            </Link>
            <button type="button" className="intro-skip" onClick={skip}>
              {t("hero.skip")}
            </button>
          </div>
        </div>
        <div className="intro-veil" aria-hidden="true" />
      </div>
    </section>
  );
}
