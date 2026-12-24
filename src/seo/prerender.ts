/**
 * The text of each page as plain, semantic HTML, written into its HTML file at build time
 * (see vite.config.ts), in the page's language. Crawlers that do not run JavaScript (Bing, AI
 * assistants, link previews) read this. Google reads it before it gets around to running the app.
 *
 * It says what the app says, from the same data and the same text files: no extra copy, no
 * keywords. React replaces it on start. Prices are left out because the catalogue is still demo
 * data (see products.ts).
 */
import { companyIn } from "../data/company";
import { categoriesIn } from "../data/categories";
import { productsIn } from "../data/products";
import { industriesIn } from "../data/industries";
import { needsIn } from "../data/solutions";
import { servicesIn } from "../data/services";
import { whyUsIn, whyUsStatementData } from "../data/whyUs";
import { langPrefix, LANGS, type Lang } from "../lib/lang";
import type { Product } from "../types";

type Tree = { [key: string]: string | Tree };
/** The interface text: texts[lang][namespace], read from src/locales by the build (vite.config.ts). */
export type Texts = Record<Lang, Record<string, Tree>>;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function translator(texts: Texts, l: Lang) {
  return (key: string, vars: Record<string, string> = {}) => {
    const [ns, path] = key.split(":", 2);
    let at: string | Tree | undefined = texts[l][ns];
    for (const part of path.split(".")) at = typeof at === "object" ? at[part] : undefined;
    if (typeof at !== "string") throw new Error(`prerender: missing text ${l} ${key}`);
    return at.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, v: string) => vars[v] ?? "");
  };
}

/** Everything that goes inside #root for one page (path null is the 404 page). */
export function prerender(path: string | null, base: string, l: Lang, texts: Texts): string {
  const t = translator(texts, l);
  const company = companyIn(l);
  const categories = categoriesIn(l);
  const family = Object.fromEntries(categories.map((c) => [c.id, c]));
  const products = productsIn(l);
  const industries = industriesIn(l);
  const isDemo = products.some((x) => x.demo);

  const href = (to: string) => `${base}${langPrefix(l)}${to ? `${to}/` : ""}`;
  const a = (to: string, text: string) => `<a href="${to}">${esc(text)}</a>`;
  const p = (text: string) => `<p>${esc(text)}</p>`;
  const header = (title: string, intro?: string) => `<h1>${esc(title)}</h1>${intro ? p(intro) : ""}`;
  const demo = () => (isDemo ? p(`${t("common:demo.title")} ${t("common:demo.body")}`) : "");
  const list = (xs: Product[]) => `<ul>${xs.map((x) => `<li>${a(href(`products/${x.slug}`), x.name)}: ${esc(x.summary)}</li>`).join("")}</ul>`;
  const families = (ids: string[]) => ids.map((id) => family[id]?.name).filter(Boolean).join(", ");
  const contact = [
    `<address>${esc(company.fullName)}<br>${esc(company.address)}`,
    company.phone ? `<br><a href="tel:${company.phone.replace(/\s/g, "")}">${esc(company.phone)}</a>` : "",
    company.email ? `<br><a href="mailto:${company.email}">${esc(company.email)}</a>` : "",
    `</address>`,
  ].join("");

  const home = () =>
    [
      `<h1>${esc(t("home:hero.line1"))} ${esc(t("home:hero.line2"))}</h1>`,
      p(t("home:hero.lede")),
      `<p>${a(href("solutions"), t("home:cta.exploreSolutions"))} · ${a(href("products"), t("home:cta.discoverProducts"))}</p>`,
      `<section><h2>${esc(t("home:products.title"))}</h2>${p(t("home:products.lede"))}`,
      categories.map((c) => `<h3>${esc(c.name)}</h3>${p(c.short)}${list(products.filter((x) => x.category === c.id))}`).join(""),
      `</section>`,
      `<section><h2>${esc(t("home:industries.title"))}</h2>${p(t("home:industries.lede"))}<ul>${industries.map((i) => `<li>${a(`${href("industries")}#${i.id}`, i.name)}: ${esc(i.need)}</li>`).join("")}</ul></section>`,
      `<section><h2>${esc(t("home:why.title"))}</h2>${p(whyUsStatementData[l])}<ul>${whyUsIn(l).map((w) => `<li><h3>${esc(w.title)}</h3>${p(w.body)}</li>`).join("")}</ul></section>`,
      `<section><h2>${esc(t("home:closing.title"))}</h2><p>${a(href("quote"), t("common:cta.quote"))}</p></section>`,
    ].join("");

  const productsPage = () =>
    [
      header(t("common:nav.products"), t("products:intro")),
      demo(),
      categories
        .map((c) => {
          const xs = products.filter((x) => x.category === c.id);
          return xs.length ? `<section><h2>${esc(c.name)}</h2>${p(c.short)}${list(xs)}</section>` : "";
        })
        .join(""),
    ].join("");

  const productPage = (x: Product) => {
    const related = products.filter((r) => r.category === x.category && r.slug !== x.slug);
    const sectors = industries.filter((i) => x.industries.includes(i.id));
    return [
      `<p>${a(href("products"), t("common:nav.products"))} / ${esc(family[x.category].name)}</p>`,
      header(x.name, x.description),
      p(x.summary),
      p(x.purchase === "quote" ? t("common:shop.priceOnQuote") : t("common:shop.orderDirect")),
      x.purchase === "quote" ? `<p>${a(`${href("quote")}?product=${x.slug}`, t("common:cta.quote"))}</p>` : "",
      x.demo ? demo() : "",
      x.specs.length ? `<section><h2>${esc(t("product:specs"))}</h2><dl>${x.specs.map((s) => `<dt>${esc(s.label)}</dt><dd>${esc(s.value)}</dd>`).join("")}</dl></section>` : "",
      sectors.length ? `<section><h2>${esc(t("product:typicalUse"))}</h2><ul>${sectors.map((i) => `<li>${a(`${href("industries")}#${i.id}`, i.name)}</li>`).join("")}</ul></section>` : "",
      related.length ? `<section><h2>${esc(t("product:related"))}</h2>${list(related)}</section>` : "",
    ].join("");
  };

  const main = (): string => {
    if (path === null) return `${header(t("notFound:heading"), t("notFound:lede"))}<p>${a(href(""), t("notFound:home"))}</p>`;
    if (path === "") return home();
    if (path === "products") return productsPage();
    if (path.startsWith("products/")) {
      const x = products.find((y) => y.slug === path.slice("products/".length));
      return x ? productPage(x) : "";
    }
    switch (path) {
      case "solutions":
        return header(t("solutions:title"), t("solutions:intro")) + `<ul>${needsIn(l).map((n) => `<li id="${n.id}"><h2>${esc(n.title)}</h2>${p(n.body)}${p(families(n.families))}</li>`).join("")}</ul>`;
      case "industries":
        return header(t("common:nav.industries"), t("industries:intro")) + `<ul>${industries.map((i) => `<li id="${i.id}"><h2>${esc(i.name)}</h2>${p(i.need)}${p(i.detail)}<h3>${esc(t("industries:recommended"))}</h3>${p(families(i.recommended))}</li>`).join("")}</ul>`;
      case "about":
        return header(t("about:title"), company.description) + `<ul>${servicesIn(l).map((s) => `<li id="${s.id}"><h2>${esc(s.title)}</h2>${p(s.body)}</li>`).join("")}</ul>`;
      case "contact":
        return header(t("contact:heading"), t("contact:intro")) + contact;
      case "quote":
        return header(t("quote:title"), t("quote:intro")) + contact;
      case "legal":
        return header(t("legal:title"), t("legal:intro", { company: company.name }));
      case "compare":
        return header(t("common:shop.compare"));
      case "cart":
        return header(t("common:shop.cart"));
      case "wishlist":
        return header(t("common:shop.wishlist"));
      default:
        return "";
    }
  };

  const nav = (
    [
      ["", t("common:nav.home")],
      ["products", t("common:nav.products")],
      ["solutions", t("common:nav.solutions")],
      ["industries", t("common:nav.industries")],
      ["about", t("common:nav.about")],
      ["contact", t("common:nav.contact")],
      ["quote", t("common:cta.quote")],
    ] as const
  )
    .map(([to, label]) => `<li>${a(href(to), label)}</li>`)
    .join("");
  // The same page in the other language, for readers and crawlers.
  const other = LANGS.find((x) => x !== l)!;
  const otherHref = `${base}${langPrefix(other)}${path ? `${path}/` : ""}`;
  const footer = [
    `<footer>`,
    p(company.description),
    contact,
    `<ul>${company.social.map((s) => `<li><a href="${esc(s.href)}" rel="me">${esc(s.label)}</a></li>`).join("")}`,
    `<li>${a(href("legal"), t("legal:title"))}</li>`,
    `<li><a href="${otherHref}" hreflang="${other}" lang="${other}">${esc(t("common:lang.switchTo"))}</a></li></ul>`,
    `</footer>`,
  ].join("");
  return `<div class="prerender"><header><a href="${href("")}">${esc(company.fullName)}</a><nav aria-label="${esc(t("common:nav.mainLabel"))}"><ul>${nav}</ul></nav></header><main>${main()}</main>${footer}</div>`;
}
