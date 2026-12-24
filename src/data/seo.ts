import { products } from "./products";
import { categoryById } from "./categories";
import { company } from "./company";

/**
 * What search engines and link previews see for each page, before any script runs.
 * Written into a real HTML file per page at build time (see vite.config.ts), so every
 * address answers "found" with its own title and description.
 */
export interface PageMeta {
  /** Path inside the site, without the base folder. "" is the home page. */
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

export const pages: PageMeta[] = [
  {
    path: "",
    fullTitle: `${company.fullName} | ${company.tagline}`,
    description: company.description,
    image: HERO,
    index: true,
  },
  {
    path: "products",
    title: "Automatic doors, operators and sensors",
    description: "Automatic sliding, telescopic, hermetic, swing, revolving and industrial doors, plus operators, sensors and access control, from GAAP in Sousse, Tunisia.",
    image: HERO,
    index: true,
    crumbs: [["Products", "products"]],
  },
  ...products.map((p) => ({
    path: `products/${p.slug}`,
    title: p.name,
    description: `${p.summary} ${categoryById[p.category].name} from GAAP, Sousse${p.purchase === "quote" ? ", priced by quotation" : ""}.`,
    image: `media/products/${p.slug}-1600.webp`,
    index: true,
    crumbs: [
      ["Products", "products"],
      [p.name, `products/${p.slug}`],
    ] as [string, string][],
  })),
  { path: "solutions", title: "Solutions", description: "Start from what the entrance has to do. Each need points to the automatic door families that answer it.", image: HERO, index: true, crumbs: [["Solutions", "solutions"]] },
  { path: "industries", title: "Industries", description: "Automatic doors for retail, malls, healthcare, hospitality, transport, offices and industrial sites, installed and maintained by GAAP.", image: HERO, index: true, crumbs: [["Industries", "industries"]] },
  { path: "about", title: "About us", description: company.description, image: HERO, index: true, crumbs: [["About us", "about"]] },
  { path: "contact", title: "Contact", description: `Contact GAAP in Sousse about an automatic door, a site or a service visit. Phone ${company.phone}.`, image: HERO, index: true, crumbs: [["Contact", "contact"]] },
  { path: "quote", title: "Request a quote", description: "Tell us about the opening and the building. GAAP configures each automatic door system to the site and prices it by quotation.", image: HERO, index: true, crumbs: [["Request a quote", "quote"]] },
  { path: "legal", title: "Legal notice", description: `Legal notice of ${company.fullName} (${company.legalName}), ${company.postal.locality}, Tunisia: company registration, terms of sale and privacy.`, index: true },
  { path: "compare", title: "Compare", description: "Compare automatic door products side by side.", index: false },
  { path: "cart", title: "Cart", description: "Your cart.", index: false },
  { path: "wishlist", title: "Wishlist", description: "Your saved products.", index: false },
];

export const siteName = company.fullName;
