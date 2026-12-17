import { useRef } from "react";
import { gsap, useGSAP, MQ } from "../../lib/motion";
import { FrameSequence, pad3, savesData } from "../../lib/frameSequence";
import { FILM } from "../../data/media";

const STOPS = 6;

/**
 * One street, six entrances. The camera walks to entrance number `stop`, and each one opens as
 * it comes near. On a phone the street can also be walked by dragging it (`onWalk`).
 */
export function Street({ size, stop, onWalk }: { size: "desktop" | "mobile"; stop: number; onWalk?: (stop: number) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const walk = useRef<((to: number) => void) | null>(null);
  const first = useRef(stop);
  const dragging = useRef(false);
  const told = useRef(onWalk);
  told.current = onWalk;
  const { dir, count } = FILM.street[size];
  const frame = (at: number) => `${dir}/${pad3(Math.round((at / (STOPS - 1)) * (count - 1)))}.webp`;

  useGSAP(
    () => {
      if (savesData()) return;
      const el = root.current!;
      const still = window.matchMedia(MQ.reduced).matches;
      const head = { at: first.current };
      const seq = new FrameSequence({ canvas: el.querySelector("canvas")!, src: (i) => `${dir}/${pad3(i)}.webp`, count, window: 10 });
      const draw = () => seq.seek(head.at / (STOPS - 1));
      draw();
      seq.load();
      walk.current = (to) => {
        const far = Math.abs(to - head.at);
        gsap.to(head, { at: to, duration: still ? 0 : 0.55 + 0.3 * far, ease: "power2.out", overwrite: true, onUpdate: draw });
      };

      let held = -1;
      let x0 = 0;
      let from = 0;
      const down = (e: PointerEvent) => {
        held = e.pointerId;
        dragging.current = true;
        x0 = e.clientX;
        from = head.at;
        gsap.killTweensOf(head);
        el.setPointerCapture(held);
      };
      const move = (e: PointerEvent) => {
        if (e.pointerId !== held) return;
        head.at = gsap.utils.clamp(0, STOPS - 1, from - (e.clientX - x0) / (el.offsetWidth * 0.6));
        draw();
        told.current?.(Math.round(head.at));
      };
      const up = (e: PointerEvent) => {
        if (e.pointerId !== held) return;
        held = -1;
        dragging.current = false;
        walk.current?.(Math.round(head.at));
      };
      if (size === "mobile") {
        el.addEventListener("pointerdown", down);
        el.addEventListener("pointermove", move);
        el.addEventListener("pointerup", up);
        el.addEventListener("pointercancel", up);
      }
      return () => {
        el.removeEventListener("pointerdown", down);
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerup", up);
        el.removeEventListener("pointercancel", up);
        gsap.killTweensOf(head);
        seq.destroy();
        walk.current = null;
      };
    },
    { dependencies: [size] },
  );

  // While dragging, the parent only follows; it must not pull the camera back.
  useGSAP(() => {
    if (!dragging.current) walk.current?.(stop);
  }, [stop]);

  return (
    <div ref={root} className="street" aria-hidden="true">
      <img src={frame(stop)} alt="" width={size === "desktop" ? 1920 : 800} height={size === "desktop" ? 720 : 640} decoding="async" draggable={false} />
      <canvas />
    </div>
  );
}
