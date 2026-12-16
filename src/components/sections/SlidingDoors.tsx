import type { ReactNode } from "react";
import { asset } from "../../lib/asset";
import { gsap, EASE_OPERATOR } from "../../lib/motion";
import "./sliding-doors.css";

/** Share of its own width a leaf travels. What is left is the meeting stile, still in view like a real parked leaf. */
const TRAVEL = 92;

/**
 * A bi-parting automatic door in front of a picture. The glass is satin: while a leaf
 * covers the picture, a soft version of it (fixed in the world, not to the leaf) shows through.
 */
export function SlidingDoors({ soft, children, className = "" }: { soft: string[]; children: ReactNode; className?: string }) {
  const glass = (
    <span className="doors-soft">
      {soft.map((src, i) => (
        <img key={src} src={src} alt="" width={200} height={250} loading="lazy" decoding="async" className={i === 0 ? "is-on" : ""} />
      ))}
    </span>
  );
  return (
    <span className={`doors ${className}`}>
      <span className="doors-way">
        {children}
        {(["left", "right"] as const).map((side) => (
          <span key={side} className={`doors-leaf is-${side}`}>
            <span className="doors-clip">{glass}</span>
            <img className="doors-frame" src={asset(`media/doors/${side}.webp`)} alt="" width={575} height={1473} loading="lazy" decoding="async" />
          </span>
        ))}
      </span>
      <img className="doors-operator" src={asset("media/doors/operator.webp")} alt="" width={1152} height={119} loading="lazy" decoding="async" />
    </span>
  );
}

/** Drives one pair of leaves. Every move starts from wherever the leaves are, so it can be interrupted at any point. */
export class DoorDrive {
  private at = { open: 0 };
  private set: ((open: number) => void)[];
  private softs: HTMLElement[];

  constructor(el: Element) {
    this.softs = [...el.querySelectorAll<HTMLElement>(".doors-soft")];
    this.set = [...el.querySelectorAll<HTMLElement>(".doors-leaf")].map((leaf, i) => {
      const dir = i === 0 ? -1 : 1;
      const x = gsap.quickSetter(leaf, "xPercent") as (v: number) => void;
      // The soft picture is twice the leaf's width, so half the percentage cancels the leaf's travel.
      const back = gsap.quickSetter(leaf.querySelector(".doors-soft"), "xPercent") as (v: number) => void;
      return (o: number) => {
        x(dir * TRAVEL * o);
        back((-dir * TRAVEL * o) / 2);
      };
    });
  }

  /** Which picture shows through the glass. */
  look(i: number) {
    this.softs.forEach((s) => [...s.children].forEach((c, k) => c.classList.toggle("is-on", k === i)));
  }

  open() {
    return this.run(1, 0.35 + 0.8 * (1 - this.at.open), EASE_OPERATOR);
  }

  close() {
    return this.run(0, 0.15 + 0.5 * this.at.open, "power2.inOut");
  }

  kill() {
    gsap.killTweensOf(this.at);
  }

  private run(open: number, duration: number, ease: gsap.EaseString | gsap.EaseFunction) {
    gsap.killTweensOf(this.at);
    return gsap.to(this.at, { open, duration, ease, onUpdate: () => this.set.forEach((s) => s(this.at.open)) });
  }
}
