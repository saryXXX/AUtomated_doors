import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import fs from "node:fs";
import path from "node:path";
import { pagesIn, homeCrumb, siteName, type PageMeta } from "./src/data/seo";
import { companyIn } from "./src/data/company";
import { prerender, type Texts } from "./src/seo/prerender";
import { DEFAULT_LANG, LANGS, langPrefix, OG_LOCALES, type Lang } from "./src/lib/lang";

const BASE = process.env.BASE_PATH || "/";
/** The public address, e.g. https://name.github.io/repo/. Without it, no absolute links or sitemap. */
const SITE = (process.env.SITE_URL || "").replace(/\/?$/, "/").replace(/^\/$/, "");
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** A page's absolute address in a language, e.g. https://site/en/products/. */
const urlOf = (pagePath: string, l: Lang) => `${SITE}${langPrefix(l)}${pagePath ? `${pagePath}/` : ""}`;

/** The interface text, src/locales/<lang>/<namespace>.json, for the page text written into each file. */
function readTexts(): Texts {
  const dir = path.resolve("src/locales");
  return Object.fromEntries(
    LANGS.map((l) => [
      l,
      Object.fromEntries(fs.readdirSync(path.join(dir, l)).filter((f) => f.endsWith(".json")).map((f) => [f.slice(0, -5), JSON.parse(fs.readFileSync(path.join(dir, l, f), "utf8"))])),
    ]),
  ) as Texts;
}

/**
 * Structured data for search engines: the business (name, address, phone, Facebook), the site,
 * this page and its breadcrumb trail, in the page's language. Only confirmed company facts
 * (src/data/company.ts). The demo catalogue gets no Product markup, so no sample price can
 * appear in search results as an offer.
 */
function structured(p: PageMeta, l: Lang, url: string, title: string, desc: string) {
  const company = companyIn(l);
  const home = urlOf("", l);
  const business = {
    "@type": "LocalBusiness",
    "@id": `${SITE}#business`,
    name: company.fullName,
    alternateName: [company.name, company.legalName],
    legalName: company.legalName,
    description: company.description,
    url: SITE,
    image: `${SITE}media/film/entrance-d-open.webp`,
    ...(company.phone && { telephone: company.phone.replace(/\s/g, "") }),
    ...(company.email && { email: company.email }),
    address: {
      "@type": "PostalAddress",
      streetAddress: company.postal.street,
      postalCode: company.postal.postalCode,
      addressLocality: company.postal.locality,
      addressCountry: company.postal.country,
    },
    sameAs: company.social.map((x) => x.href),
  };
  const graph: Record<string, unknown>[] = [
    business,
    { "@type": "WebSite", "@id": `${SITE}#website`, url: SITE, name: siteName, inLanguage: LANGS, publisher: { "@id": `${SITE}#business` } },
    {
      "@type": "WebPage",
      "@id": `${url}#page`,
      url,
      name: title,
      description: desc,
      inLanguage: l,
      isPartOf: { "@id": `${SITE}#website` },
      about: { "@id": `${SITE}#business` },
      ...(p.image && { primaryImageOfPage: `${SITE}${p.image}` }),
      ...(p.crumbs && { breadcrumb: { "@id": `${url}#breadcrumb` } }),
    },
  ];
  if (p.crumbs)
    graph.push({
      "@type": "BreadcrumbList",
      "@id": `${url}#breadcrumb`,
      itemListElement: [[homeCrumb(l), ""], ...p.crumbs].map(([name, at], i) => ({ "@type": "ListItem", position: i + 1, name, item: at ? urlOf(at, l) : home })),
    });
  // "<" is escaped so no text can close the script element early.
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
}

/**
 * The page text in #root (src/seo/prerender.ts) is for crawlers and for visitors without
 * JavaScript. While the app starts it stays hidden, so visitors never see it flash unstyled;
 * React then replaces it. If the app has not started after 6 s, the text shows. With
 * JavaScript off it shows at once. CSS only: the site's security policy allows no inline script.
 */
const PRERENDER_STYLE = [
  `<style>.prerender{visibility:hidden;max-width:62ch;margin:0 auto;padding:2rem 1.25rem;animation:prerender-show 0s 6s forwards}.prerender ul{padding-left:1.25rem}.prerender h1{font-size:2rem;line-height:1.05;margin:2rem 0 1rem}.prerender h2{font-size:1.375rem;margin:2.5rem 0 .75rem}.prerender h3{font-weight:600;margin-top:1.5rem}.prerender a{text-decoration:underline}.prerender dt{font-weight:600}@keyframes prerender-show{to{visibility:visible}}</style>`,
  `<noscript><style>.prerender{visibility:visible;animation:none}</style></noscript>`,
].join("\n    ");

/**
 * One real HTML file per page and per language (French at the root, English under en/), so each
 * address answers "found" (not GitHub Pages' 404 fallback) and carries its own language, title,
 * description, canonical address, the address of the other language (hreflang) and link preview.
 * The app then starts as usual. Also writes 404.html, sitemap.xml (both languages, with their
 * alternates) and robots.txt.
 */
function pageFiles() {
  let out = "dist";
  const head = (p: PageMeta | null, l: Lang) => {
    const name = companyIn(l).fullName;
    const title = p?.fullTitle ?? (p?.title ? `${p.title} | ${name}` : p ? name : `${l === "fr" ? "Page introuvable" : "Page not found"} | ${name}`);
    const desc = p?.description ?? (l === "fr" ? "Cette page n’existe pas." : "This page does not exist.");
    const url = p && SITE ? urlOf(p.path, l) : "";
    const alternates = p && SITE && p.index
      ? [...LANGS.map((x) => `<link rel="alternate" hreflang="${x}" href="${urlOf(p.path, x)}" />`), `<link rel="alternate" hreflang="x-default" href="${urlOf(p.path, DEFAULT_LANG)}" />`]
      : [];
    const tags = [
      `<title>${esc(title)}</title>`,
      `<meta name="description" content="${esc(desc)}" />`,
      !p || !p.index ? `<meta name="robots" content="noindex" />` : "",
      url ? `<link rel="canonical" href="${url}" />` : "",
      ...alternates,
      `<meta property="og:site_name" content="${esc(name)}" />`,
      `<meta property="og:locale" content="${OG_LOCALES[l]}" />`,
      ...LANGS.filter((x) => x !== l).map((x) => `<meta property="og:locale:alternate" content="${OG_LOCALES[x]}" />`),
      `<meta property="og:title" content="${esc(title)}" />`,
      `<meta property="og:description" content="${esc(desc)}" />`,
      `<meta property="og:type" content="${p?.path.startsWith("products/") ? "product" : "website"}" />`,
      url ? `<meta property="og:url" content="${url}" />` : "",
      p?.image && SITE ? `<meta property="og:image" content="${SITE}${p.image}" />` : "",
      `<meta name="twitter:card" content="${p?.image ? "summary_large_image" : "summary"}" />`,
      p && SITE ? `<script type="application/ld+json">${structured(p, l, url, title, desc)}</script>` : "",
    ];
    return tags.filter(Boolean).join("\n    ");
  };
  return {
    name: "page-files",
    apply: "build" as const,
    configResolved(c: { build: { outDir: string }; root: string }) {
      out = path.resolve(c.root, c.build.outDir);
    },
    closeBundle() {
      const texts = readTexts();
      const shell = fs.readFileSync(path.join(out, "index.html"), "utf8");
      const strip = shell.replace(/\s*<title>[\s\S]*?<\/title>/, "").replace(/\s*<meta name="description"[^>]*>/, "");
      const write = (file: string, p: PageMeta | null, l: Lang) => {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        const html = strip
          .replace(/<html lang="[^"]*">/, `<html lang="${l}">`)
          .replace("</head>", `    ${head(p, l)}\n    ${PRERENDER_STYLE}\n  </head>`)
          .replace('<div id="root"></div>', () => `<div id="root">${prerender(p ? p.path : null, BASE, l, texts)}</div>`);
        fs.writeFileSync(file, html);
      };
      for (const l of LANGS) for (const p of pagesIn(l)) write(path.join(out, langPrefix(l), p.path, "index.html"), p, l);
      // One 404 page serves both languages: the app shows it in the language of the address.
      write(path.join(out, "404.html"), null, DEFAULT_LANG);
      if (SITE) {
        const urls = LANGS.flatMap((l) =>
          pagesIn(l)
            .filter((p) => p.index)
            .map((p) =>
              [
                `  <url>`,
                `    <loc>${urlOf(p.path, l)}</loc>`,
                ...LANGS.map((x) => `    <xhtml:link rel="alternate" hreflang="${x}" href="${urlOf(p.path, x)}"/>`),
                `    <xhtml:link rel="alternate" hreflang="x-default" href="${urlOf(p.path, DEFAULT_LANG)}"/>`,
                `  </url>`,
              ].join("\n"),
            ),
        );
        fs.writeFileSync(
          path.join(out, "sitemap.xml"),
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`,
        );
        fs.writeFileSync(path.join(out, "robots.txt"), `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: ${SITE}sitemap.xml\n`);
      }
    },
  };
}

export default defineConfig({
  // Set by the GitHub Pages workflow, where the site lives in a sub-folder.
  base: BASE,
  plugins: [react(), tailwindcss(), pageFiles()],
  build: {
    rolldownOptions: {
      output: {
        // Libraries change far less often than the site, so they get their own files that stay
        // cached in visitors' browsers across site updates.
        codeSplitting: {
          groups: [
            { name: "react", test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler|zustand)[\\/]/, priority: 2 },
            { name: "gsap", test: /node_modules[\\/](gsap|@gsap)[\\/]/, priority: 2 },
            { name: "vendor", test: /node_modules[\\/]/, priority: 1 },
          ],
        },
      },
    },
  },
  server: { port: 5173 },
  preview: { port: 4500 },
});
