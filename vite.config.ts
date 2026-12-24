import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import fs from "node:fs";
import path from "node:path";
import { pages, siteName, type PageMeta } from "./src/data/seo";
import { company } from "./src/data/company";

const BASE = process.env.BASE_PATH || "/";
/** The public address, e.g. https://name.github.io/repo/. Without it, no absolute links or sitemap. */
const SITE = (process.env.SITE_URL || "").replace(/\/?$/, "/").replace(/^\/$/, "");
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * Structured data for search engines: the business (name, address, phone, Facebook), the site,
 * this page and its breadcrumb trail. Only confirmed company facts (src/data/company.ts). The demo
 * catalogue gets no Product markup, so no sample price can appear in search results as an offer.
 */
function structured(p: PageMeta, url: string, title: string, desc: string) {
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
    { "@type": "WebSite", "@id": `${SITE}#website`, url: SITE, name: siteName, inLanguage: "en", publisher: { "@id": `${SITE}#business` } },
    {
      "@type": "WebPage",
      "@id": `${url}#page`,
      url,
      name: title,
      description: desc,
      inLanguage: "en",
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
      itemListElement: [["Home", ""], ...p.crumbs].map(([name, at], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${SITE}${at ? `${at}/` : ""}` })),
    });
  // "<" is escaped so no text can close the script element early.
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
}

/**
 * One real HTML file per page, so each address answers "found" (not GitHub Pages' 404 fallback)
 * and carries its own title, description, canonical address and link preview. The app then
 * starts as usual. Also writes 404.html, sitemap.xml and robots.txt.
 */
function pageFiles() {
  let out = "dist";
  const head = (p: PageMeta | null) => {
    const title = p?.fullTitle ?? (p?.title ? `${p.title} | ${siteName}` : p ? siteName : `Page not found | ${siteName}`);
    const desc = p?.description ?? "This page does not exist.";
    const url = p && SITE ? `${SITE}${p.path ? `${p.path}/` : ""}` : "";
    const tags = [
      `<title>${esc(title)}</title>`,
      `<meta name="description" content="${esc(desc)}" />`,
      !p || !p.index ? `<meta name="robots" content="noindex" />` : "",
      url ? `<link rel="canonical" href="${url}" />` : "",
      `<meta property="og:site_name" content="${esc(siteName)}" />`,
      `<meta property="og:title" content="${esc(title)}" />`,
      `<meta property="og:description" content="${esc(desc)}" />`,
      `<meta property="og:type" content="${p?.path.startsWith("products/") ? "product" : "website"}" />`,
      url ? `<meta property="og:url" content="${url}" />` : "",
      p?.image && SITE ? `<meta property="og:image" content="${SITE}${p.image}" />` : "",
      `<meta name="twitter:card" content="${p?.image ? "summary_large_image" : "summary"}" />`,
      p && SITE ? `<script type="application/ld+json">${structured(p, url, title, desc)}</script>` : "",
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
      const shell = fs.readFileSync(path.join(out, "index.html"), "utf8");
      const strip = shell.replace(/\s*<title>[\s\S]*?<\/title>/, "").replace(/\s*<meta name="description"[^>]*>/, "");
      const write = (file: string, p: PageMeta | null) => {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, strip.replace("</head>", `    ${head(p)}\n  </head>`));
      };
      for (const p of pages) write(path.join(out, p.path, "index.html"), p);
      write(path.join(out, "404.html"), null);
      if (SITE) {
        const urls = pages.filter((p) => p.index).map((p) => `  <url><loc>${SITE}${p.path ? `${p.path}/` : ""}</loc></url>`);
        fs.writeFileSync(path.join(out, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`);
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
