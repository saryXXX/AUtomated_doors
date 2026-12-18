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
}

const HERO = "media/film/entrance-d-open.webp";

export const pages: PageMeta[] = [
  { path: "", description: company.description, image: HERO, index: true },
  { path: "products", title: "Products", description: "Automatic sliding, telescopic, hermetic, swing, revolving and industrial doors, plus operators, sensors and access control.", image: HERO, index: true },
  ...products.map((p) => ({
    path: `products/${p.slug}`,
    title: p.name,
    description: `${p.summary} ${categoryById[p.category].name}${p.purchase === "quote" ? ", priced by quotation" : ""}.`,
    image: `media/products/${p.slug}-1600.webp`,
    index: true,
  })),
  { path: "solutions", title: "Solutions", description: "Start from what the entrance has to do. Each need points to the door families that answer it.", image: HERO, index: true },
  { path: "industries", title: "Industries", description: "Automatic doors for retail, malls, healthcare, hospitality, transport, offices and industrial sites.", image: HERO, index: true },
  { path: "about", title: "About us", description: company.description, image: HERO, index: true },
  { path: "contact", title: "Contact our experts", description: "Questions about a door, a site or a service visit. For a priced proposal, use the quotation form.", image: HERO, index: true },
  { path: "quote", title: "Request a quote", description: "Tell us about the opening and the building. Automatic door systems are configured to each site and priced by quotation.", image: HERO, index: true },
  { path: "legal", title: "Legal notice", description: `Legal notice for ${company.name}.`, index: true },
  { path: "compare", title: "Compare", description: "Compare automatic door products side by side.", index: false },
  { path: "cart", title: "Cart", description: "Your cart.", index: false },
  { path: "wishlist", title: "Wishlist", description: "Your saved products.", index: false },
];

export const siteName = company.name;
