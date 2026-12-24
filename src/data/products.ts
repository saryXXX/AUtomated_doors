import type { Product } from "../types";
import catalogue from "../../content/catalogue.json" with { type: "json" };

/**
 * The catalogue. content/catalogue.json is the starting content; once the admin dashboard is
 * running, the database is the source and the publisher writes its snapshot to that file
 * before each build.
 *
 * The starting entries are a DEMO CATALOGUE (demo: true): names, specifications and prices are
 * sample data so the shop can be built and tested. They are NOT real offers and must be
 * replaced with the company's real catalogue before launch.
 */
export const products = catalogue.products as Product[];

export const productBySlug = Object.fromEntries(products.map((p) => [p.slug, p])) as Record<string, Product>;
export const isDemoCatalogue = products.some((p) => p.demo);
