import { productsIn } from "./products";
import { categoriesIn } from "./categories";
import { companyIn } from "./company";
import type { Lang } from "../lib/lang";

/**
 * What search engines and link previews see for each page, before any script runs.
 * Written into a real HTML file per page and per language at build time (see vite.config.ts),
 * so every address answers "found" with its own title and description.
 * French drafted, to be reviewed by GAAP.
 */
export interface PageMeta {
  /** Path inside the site, without the base folder or the language folder. "" is the home page. */
  path: string;
  /** Page title without the company name, which is added. Home has none. */
  title?: string;
  description: string;
  /** Picture for link previews, inside public/. */
  image?: string;
  /** Pages that only make sense for one visitor (cart, wishlist) stay out of search results. */
  index: boolean;
  /** The trail shown to search engines, home first. Each step is [name, path]. */
  crumbs?: [string, string][];
  /** The full title, when it should not be "title | site name". */
  fullTitle?: string;
}

const HERO = "media/film/entrance-d-open.webp";

const words = {
  fr: {
    home: "Accueil",
    products: ["Produits", "Portes automatiques, opérateurs et capteurs", "Portes automatiques coulissantes, télescopiques, hermétiques, battantes, tambour et industrielles, opérateurs, capteurs et contrôle d’accès, par GAAP à Sousse, en Tunisie."],
    productDesc: (summary: string, family: string, quote: boolean) => `${summary} ${family} par GAAP, Sousse${quote ? ", sur devis" : ""}.`,
    solutions: ["Solutions", "Partez de ce que l’entrée doit accomplir. Chaque besoin renvoie aux familles de portes automatiques qui y répondent."],
    industries: ["Secteurs", "Portes automatiques pour le commerce, les centres commerciaux, la santé, l’hôtellerie, les transports, les bureaux et l’industrie, installées et entretenues par GAAP."],
    about: "À propos",
    contact: ["Contact", (phone: string) => `Contactez GAAP à Sousse pour une porte automatique, un chantier ou une intervention. Téléphone ${phone}.`],
    quote: ["Demander un devis", "Décrivez la baie et le bâtiment. GAAP configure chaque système de porte automatique selon le site et l’établit sur devis."],
    legal: ["Mentions légales", (full: string, legal: string, city: string) => `Mentions légales de ${full} (${legal}), ${city}, Tunisie\u00a0: immatriculation, conditions de vente et confidentialité.`],
    compare: ["Comparer", "Comparez des produits de portes automatiques côte à côte."],
    cart: ["Panier", "Votre panier."],
    wishlist: ["Favoris", "Vos produits enregistrés."],
  },
  en: {
    home: "Home",
    products: ["Products", "Automatic doors, operators and sensors", "Automatic sliding, telescopic, hermetic, swing, revolving and industrial doors, plus operators, sensors and access control, from GAAP in Sousse, Tunisia."],
    productDesc: (summary: string, family: string, quote: boolean) => `${summary} ${family} from GAAP, Sousse${quote ? ", priced by quotation" : ""}.`,
    solutions: ["Solutions", "Start from what the entrance has to do. Each need points to the automatic door families that answer it."],
    industries: ["Industries", "Automatic doors for retail, malls, healthcare, hospitality, transport, offices and industrial sites, installed and maintained by GAAP."],
    about: "About us",
    contact: ["Contact", (phone: string) => `Contact GAAP in Sousse about an automatic door, a site or a service visit. Phone ${phone}.`],
    quote: ["Request a quote", "Tell us about the opening and the building. GAAP configures each automatic door system to the site and prices it by quotation."],
    legal: ["Legal notice", (full: string, legal: string, city: string) => `Legal notice of ${full} (${legal}), ${city}, Tunisia: company registration, terms of sale and privacy.`],
    compare: ["Compare", "Compare automatic door products side by side."],
    cart: ["Cart", "Your cart."],
    wishlist: ["Wishlist", "Your saved products."],
  },
} as const;

/** Every page of the site in one language. Paths are the same in both languages. */
export function pagesIn(l: Lang): PageMeta[] {
  const w = words[l];
  const company = companyIn(l);
  const family = Object.fromEntries(categoriesIn(l).map((c) => [c.id, c.name]));
  return [
    { path: "", fullTitle: `${company.fullName} | ${company.tagline}`, description: company.description, image: HERO, index: true },
    { path: "products", title: w.products[1], description: w.products[2], image: HERO, index: true, crumbs: [[w.products[0], "products"]] },
    ...productsIn(l).map((p) => ({
      path: `products/${p.slug}`,
      title: p.name,
      description: w.productDesc(p.summary, family[p.category], p.purchase === "quote"),
      image: `media/products/${p.slug}-1600.webp`,
      index: true,
      crumbs: [
        [w.products[0], "products"],
        [p.name, `products/${p.slug}`],
      ] as [string, string][],
    })),
    { path: "solutions", title: w.solutions[0], description: w.solutions[1], image: HERO, index: true, crumbs: [[w.solutions[0], "solutions"]] },
    { path: "industries", title: w.industries[0], description: w.industries[1], image: HERO, index: true, crumbs: [[w.industries[0], "industries"]] },
    { path: "about", title: w.about, description: company.description, image: HERO, index: true, crumbs: [[w.about, "about"]] },
    { path: "contact", title: w.contact[0], description: w.contact[1](company.phone), image: HERO, index: true, crumbs: [[w.contact[0], "contact"]] },
    { path: "quote", title: w.quote[0], description: w.quote[1], image: HERO, index: true, crumbs: [[w.quote[0], "quote"]] },
    { path: "legal", title: w.legal[0], description: w.legal[1](company.fullName, company.legalName, company.postal.locality), index: true },
    { path: "compare", title: w.compare[0], description: w.compare[1], index: false },
    { path: "cart", title: w.cart[0], description: w.cart[1], index: false },
    { path: "wishlist", title: w.wishlist[0], description: w.wishlist[1], index: false },
  ];
}

/** "Home" in each language, the first step of every breadcrumb. */
export const homeCrumb = (l: Lang) => words[l].home;

export const siteName = companyIn("fr").fullName;
