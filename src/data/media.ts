import { asset } from "../lib/asset";
/**
 * Image and film manifest. Everything here is a computer-generated render made for
 * this site (scrollcraft/builds/home/render). None of it shows a real installation.
 */
export const FILM = {
  entrance: { desktop: { dir: asset("media/film/entrance-d"), count: 160 }, mobile: { dir: asset("media/film/entrance-m"), count: 120 } },
  tech: { desktop: { dir: asset("media/film/tech-d"), count: 121 }, mobile: { dir: asset("media/film/tech-m"), count: 85 } },
  close: { desktop: { dir: asset("media/film/close-d"), count: 111 } },
} as const;

/** Studio render of a product, by slug. */
export const productRender = (slug: string) => ({
  src: asset(`media/products/${slug}-800.webp`),
  srcSet: `${asset(`media/products/${slug}-800.webp`)} 800w, ${asset(`media/products/${slug}-1600.webp`)} 1600w`,
});
