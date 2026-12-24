import type { Product } from "../types";
import { lang, type Lang } from "../lib/lang";
import catalogue from "../../content/catalogue.json" with { type: "json" };

/**
 * The catalogue. content/catalogue.json is the starting content; once the admin dashboard is
 * running, the database is the source and the publisher writes its snapshot to that file
 * before each build.
 *
 * The starting entries are a DEMO CATALOGUE (demo: true): names, specifications and prices are
 * sample data so the shop can be built and tested. They are NOT real offers and must be
 * replaced with the company's real catalogue before launch.
 *
 * Text is stored in English with optional French fields (nameFr, ...). A French field that is
 * missing falls back to the English one, so a product is never blank.
 */
const raw = catalogue.products as Product[];

function inLang(p: Product, l: Lang): Product {
  if (l === "en") return p;
  return {
    ...p,
    name: p.nameFr || p.name,
    summary: p.summaryFr || p.summary,
    description: p.descriptionFr || p.description,
    specs: p.specs.map((s) => ({ ...s, label: s.labelFr || s.label, value: s.valueFr || s.value })),
    ...(p.photos && { photos: p.photos.map((ph) => ({ ...ph, alt: ph.altFr || ph.alt })) }),
  };
}

export const productsIn = (l: Lang) => raw.map((p) => inLang(p, l));
export const products = productsIn(lang);

export const productBySlug = Object.fromEntries(products.map((p) => [p.slug, p])) as Record<string, Product>;
export const isDemoCatalogue = products.some((p) => p.demo);
