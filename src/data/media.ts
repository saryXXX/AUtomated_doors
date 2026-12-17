import { asset } from "../lib/asset";
/**
 * Image and film manifest. Everything here is a computer-generated render made for
 * this site (scrollcraft/builds/home/render). None of it shows a real installation.
 */
export const FILM = {
  entrance: { desktop: { dir: asset("media/film/entrance-d"), count: 160 }, mobile: { dir: asset("media/film/entrance-m"), count: 120 } },
  tech: { desktop: { dir: asset("media/film/tech-d"), count: 121 }, mobile: { dir: asset("media/film/tech-m"), count: 85 } },
  /** The street behind the navigation: 24 frames from one entrance to the next. */
  street: { desktop: { dir: asset("media/film/street-d"), count: 121 }, mobile: { dir: asset("media/film/street-m"), count: 121 } },
  close: { desktop: { dir: asset("media/film/close-d"), count: 111 } },
} as const;

/** Turntable film of one product per family: a full turn and a full working cycle, so it loops. */
export const SPIN_FRAMES = 72;
export const spin = (family: string, size: "d" | "m") => ({
  dir: asset(`media/spin/${family}-${size}`),
  still: asset(`media/spin/${family}-${size}/000.webp`),
  edge: asset(`media/spin/${family}-edge.webp`),
});

/** Studio render of a product, by slug. */
export const productRender = (slug: string) => ({
  src: asset(`media/products/${slug}-800.webp`),
  srcSet: `${asset(`media/products/${slug}-800.webp`)} 800w, ${asset(`media/products/${slug}-1600.webp`)} 1600w`,
});
