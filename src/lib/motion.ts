import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CustomEase } from "gsap/CustomEase";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, CustomEase, useGSAP);

// Phone browsers resize the viewport as the address bar shows and hides. Recomputing
// every pin on that resize is what makes pinned scenes jump on mobile.
ScrollTrigger.config({ ignoreMobileResize: true });

// Web fonts swap in after the first measurement and rewrap text, which moves every pin below them.
document.fonts?.addEventListener("loadingdone", () => ScrollTrigger.refresh());

/** The site's one easing family. Matches --ease-out-soft / --ease-door in CSS. */
export const EASE_OUT = "expo.out";
/** Gentle in-out: motion answers the first tick of scroll instead of idling through a steep ease. */
export const EASE_DOOR = "power1.inOut";
/**
 * Automatic door operator profile: a short acceleration, a fast travel, then a long
 * soft "check speed" deceleration into the stop. Time-based, used for the intro doors.
 */
export const EASE_OPERATOR = CustomEase.create("operator", "M0,0 C0.36,0 0.16,1 1,1");
/** One scrub smoothing for every scroll scene, so all sections follow the wheel at the same lag. */
export const SCRUB = 0.4;
/**
 * Smoothing for the pinned films. A little more than SCRUB, so the camera has some mass, and the
 * same in every film so neighbouring scenes follow the wheel alike. Phones already coast after a
 * swipe, so they get less.
 */
export const SCRUB_FILM = { desktop: 0.8, mobile: 0.45 } as const;

/** Media queries shared by every scroll scene (used with gsap.matchMedia). */
export const MQ = {
  motion: "(prefers-reduced-motion: no-preference)",
  reduced: "(prefers-reduced-motion: reduce)",
  desktop: "(min-width: 900px) and (prefers-reduced-motion: no-preference)",
  mobile: "(max-width: 899px) and (prefers-reduced-motion: no-preference)",
  finePointer: "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
} as const;

export { gsap, ScrollTrigger, useGSAP };
