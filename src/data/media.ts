import { asset } from "../lib/asset";
import { productBySlug } from "./products";
import type { Video } from "../types";
/**
 * Image and film manifest. Everything here is a computer-generated render made for
 * this site (scrollcraft/builds/home/render). None of it shows a real installation.
 */
export const FILM = {
  entrance: { desktop: { dir: asset("media/film/entrance-d"), count: 160 }, mobile: { dir: asset("media/film/entrance-m"), count: 120 } },
  tech: { desktop: { dir: asset("media/film/tech-d"), count: 121 }, mobile: { dir: asset("media/film/tech-m"), count: 85 } },
  /** The street behind the navigation: 24 frames from one entrance to the next. */
  street: { desktop: { dir: asset("media/film/street-d"), count: 121 }, mobile: { dir: asset("media/film/street-m"), count: 121 } },
  close: { desktop: { dir: asset("media/film/close-d"), count: 111 }, mobile: { dir: asset("media/film/close-m"), count: 56 } },
} as const;

/** Turntable film of one product per family: a full turn and a full working cycle, so it loops. */
export const SPIN_FRAMES = 72;
export const spin = (family: string, size: "d" | "m") => ({
  dir: asset(`media/spin/${family}-${size}`),
  still: asset(`media/spin/${family}-${size}/000.webp`),
  edge: asset(`media/spin/${family}-edge.webp`),
});

/**
 * One family's working cycle, filmed from a fixed camera: shut, opening the way that type of
 * door really moves, held open, closing, shut again. First and last frame match the poster.
 */
export const cycleFilm = (family: string) => ({
  mp4: asset(`media/cycle/${family}.mp4`),
  poster: asset(`media/cycle/${family}.webp`),
});

/** Each catalogue product's own turntable film. Products shown by a family film on the home page share it. */
const SPIN_OF: Record<string, string> = {
  "bi-parting-sliding-door": "sliding",
  "telescopic-bi-parting-door": "telescopic",
  "hermetic-sliding-door": "hermetic",
  "swing-door-operator-set": "swing",
  "three-wing-revolving-door": "revolving",
  "high-speed-roll-door": "industrial",
  "sliding-door-operator": "operators",
  "radar-motion-sensor": "access-sensors",
};
/** Products whose working cycle differs from their family's film have a film of their own. */
const OWN_CYCLE = new Set(["single-leaf-sliding-door", "swing-door-operator", "presence-safety-sensor", "safety-light-beam", "key-switch", "program-selector"]);
/** A product's working-cycle film: its family's, its own where it works differently, else its category's. */
export const productCycle = (slug: string, category: string) => cycleFilm(SPIN_OF[slug] ?? (OWN_CYCLE.has(slug) ? slug : category));

/** A product's turntable: its own Blender render when one was made in the dashboard, else its family's. */
export const productSpin = (slug: string, size: "d" | "m") => {
  const own = productBySlug[slug]?.spin;
  if (own) return { dir: asset(`${own.dir}/${size}`), still: asset(`${own.dir}/${size}/000.webp`), edge: asset(own.edge), count: own.count };
  return { ...spin(SPIN_OF[slug] ?? slug, size), count: SPIN_FRAMES };
};

/** Site paths of a rendered video, resolved against the address the site is served from. */
export const videoSources = (v: Video) => ({ mp4: asset(v.mp4), webm: asset(v.webm), poster: asset(v.poster) });

/** Studio render of a product, by slug. */
export const productRender = (slug: string) => ({
  src: asset(`media/products/${slug}-800.webp`),
  srcSet: `${asset(`media/products/${slug}-800.webp`)} 800w, ${asset(`media/products/${slug}-1600.webp`)} 1600w`,
});
