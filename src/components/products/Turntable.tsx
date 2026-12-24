import { useEffect, useRef } from "react";
import { gsap, useGSAP, MQ } from "../../lib/motion";
import { FrameSequence, pad3, savesData } from "../../lib/frameSequence";
import { productSpin } from "../../data/media";
import { track } from "../../lib/track";
import { t } from "../../i18n";
import "./turntable.css";

/** A turn that several turntables follow, so products can be compared at the same angle. 1 is one full turn. */
/** `rest` is the time until which turning on its own waits, shared so that holding any one of them pauses all. */
export type TurnSync = { turn: number; rest: number; subs: Set<() => void>; set: (turn: number) => void };
export const makeSync = (turn = 0): TurnSync => {
  const s: TurnSync = { turn, rest: 0, subs: new Set(), set: (t) => ((s.turn = t), s.subs.forEach((f) => f())) };
  return s;
};

const still = () => window.matchMedia(MQ.reduced).matches;

/**
 * A product on a turntable: a pre-rendered film of one full turn, in which a door also opens and
 * closes once. It turns by dragging, by arrow keys, by `auto` (seconds per turn), or toward `target`.
 */
export function Turntable({
  slug,
  size = "m",
  sync,
  auto = 0,
  target,
  intro = 0,
  label,
  className = "",
}: {
  slug: string;
  size?: "d" | "m";
  sync?: TurnSync;
  auto?: number;
  target?: number;
  intro?: number;
  label: string;
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const own = useRef<TurnSync>(sync ?? makeSync(target ?? 0));
  const turnTo = useRef<(t: number) => void>(() => {});
  const { dir, still: poster, count } = productSpin(slug, size);

  useGSAP(
    () => {
      const el = root.current!;
      const S = sync ?? own.current;
      if (savesData()) return;
      const seq = new FrameSequence({
        canvas: el.querySelector("canvas")!,
        src: (i) => `${dir}/${pad3(i)}.webp`,
        count,
        window: 14,
        loop: true,
        onFirstDraw: () => {
          el.classList.add("has-film");
          if (intro && !sync && !still()) gsap.from(S, { turn: S.turn - intro, duration: 1.5, ease: "power3.out", onUpdate: () => S.set(S.turn) });
        },
      });
      const draw = () => seq.seekTurn(S.turn);
      S.subs.add(draw);
      seq.load();
      draw();
      turnTo.current = (t) => gsap.to(S, { turn: t, duration: still() ? 0 : 1.6, ease: "power2.inOut", overwrite: true, onUpdate: () => S.set(S.turn) });

      // Turning on its own, only while on screen and not held.
      let seen = true;
      const io = new IntersectionObserver(([e]) => (seen = e.isIntersecting));
      io.observe(el);
      const spinOn = (_t: number, dt: number) => {
        if (auto && seen && performance.now() > S.rest && !gsap.isTweening(S)) S.set(S.turn + dt / 1000 / auto);
      };
      if (auto && !still()) gsap.ticker.add(spinOn);

      let id = -1;
      let x0 = 0;
      let from = 0;
      const down = (e: PointerEvent) => {
        if (e.button) return;
        id = e.pointerId;
        track("spin", slug);
        S.rest = Infinity;
        x0 = e.clientX;
        from = S.turn;
        gsap.killTweensOf(S);
        el.setPointerCapture(id);
        el.classList.add("is-held");
      };
      const move = (e: PointerEvent) => {
        if (e.pointerId === id) S.set(from - (e.clientX - x0) / Math.max(320, el.offsetWidth * 1.4));
      };
      const up = (e: PointerEvent) => {
        if (e.pointerId !== id) return;
        id = -1;
        S.rest = performance.now() + 1800;
        el.classList.remove("is-held");
      };
      const key = (e: KeyboardEvent) => {
        const k = e.key === "ArrowLeft" ? 1 : e.key === "ArrowRight" ? -1 : 0;
        if (!k) return;
        e.preventDefault();
        S.rest = performance.now() + 2500;
        gsap.to(S, { turn: S.turn + k / 12, duration: 0.35, ease: "power2.out", overwrite: true, onUpdate: () => S.set(S.turn) });
      };
      el.addEventListener("pointerdown", down);
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", up);
      el.addEventListener("pointercancel", up);
      el.addEventListener("keydown", key);
      return () => {
        io.disconnect();
        gsap.ticker.remove(spinOn);
        S.subs.delete(draw);
        gsap.killTweensOf(S);
        ["pointerdown", "pointermove", "pointerup", "pointercancel", "keydown"].forEach((t, i) => el.removeEventListener(t, [down, move, up, up, key][i] as EventListener));
        seq.destroy();
        el.classList.remove("has-film");
      };
    },
    { dependencies: [dir, count], scope: root },
  );

  useEffect(() => {
    if (target !== undefined) turnTo.current(target);
  }, [target]);

  return (
    <div ref={root} className={`turntable ${className}`} role="img" aria-label={t("product:turntable", { label })} tabIndex={0}>
      <img src={poster} alt="" width={size === "d" ? 1400 : 900} height={size === "d" ? 1120 : 720} decoding="async" draggable={false} />
      <canvas />
    </div>
  );
}
