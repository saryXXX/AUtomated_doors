// Checks a finished build before it ships. Run after `vite build`:
//   SITE_URL=https://example.tn/ BASE_PATH=/ node scripts/check-dist.mjs
// Fails (exit 1) on anything that would break pages, links or search results.
import fs from "node:fs";
import path from "node:path";

const dist = path.resolve(process.env.DIST_DIR || "dist");
// Releases built by the publisher leave media out: renders are served from the web image (STATIC_ROOT
// holds them, as public/media/...) and uploads from the media volume (MEDIA_UPLOADS, as <id>/...).
const staticRoot = process.env.STATIC_ROOT ? path.resolve(process.env.STATIC_ROOT) : null;
const uploads = process.env.MEDIA_UPLOADS ? path.resolve(process.env.MEDIA_UPLOADS) : null;
const base = process.env.BASE_PATH || "/";
const site = process.env.SITE_URL ? process.env.SITE_URL.replace(/\/?$/, "/") : null;
const problems = [];
const fail = (msg) => problems.push(msg);
const read = (rel) => fs.readFileSync(path.join(dist, rel), "utf8");
const exists = (rel) => fs.existsSync(path.join(dist, rel));

for (const f of ["index.html", "404.html", "favicon.svg"]) if (!exists(f)) fail(`missing ${f}`);

function found(target) {
  if (exists(target)) return true;
  if (uploads && target.startsWith("media/u/")) return fs.existsSync(path.join(uploads, target.slice("media/u/".length)));
  if (staticRoot && target.startsWith("media/")) return fs.existsSync(path.join(staticRoot, target));
  return false;
}

// Every file a page points at with the base path must exist in the build.
function checkRefs(rel, html) {
  for (const [, ref] of html.matchAll(/(?:src|href)="([^"#?]+)"/g)) {
    if (/^(https?:|mailto:|tel:|data:)/.test(ref)) continue;
    if (!ref.startsWith(base)) { fail(`${rel}: ${ref} does not start with the base path ${base}`); continue; }
    const target = ref.slice(base.length);
    if (target === "" || target.endsWith("/")) continue; // page links, checked through the sitemap
    if (!found(target)) fail(`${rel}: ${ref} is not in the build`);
  }
}

function checkPage(rel, { url, index }) {
  const html = read(rel);
  checkRefs(rel, html);
  if (!/<title>[^<]{5,}<\/title>/.test(html)) fail(`${rel}: no title`);
  if (index && !/<meta name="description" content="[^"]{30,}"/.test(html)) fail(`${rel}: no description`);
  const noindex = /<meta name="robots" content="noindex/.test(html);
  if (index && noindex) fail(`${rel}: listed in the sitemap but marked noindex`);
  if (url) {
    const canon = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    if (canon !== url) fail(`${rel}: canonical ${canon} should be ${url}`);
  }
  for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(json); } catch (e) { fail(`${rel}: structured data does not parse (${e.message})`); }
  }
}

// French at the root, English under en/. Each indexed page names its language, lists both versions
// and the default (hreflang), and the other version names it back.
const langOf = (url) => (url.slice(site.length).startsWith("en/") ? "en" : "fr");
function checkLanguages(rel, url) {
  const html = read(rel);
  const lang = langOf(url);
  if (!html.includes(`<html lang="${lang}">`)) fail(`${rel}: should be <html lang="${lang}">`);
  const alt = Object.fromEntries([...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => [m[1], m[2]]));
  for (const k of ["fr", "en", "x-default"]) if (!alt[k]) fail(`${rel}: no hreflang ${k}`);
  if (alt[lang] !== url) fail(`${rel}: hreflang ${lang} should be its own address ${url}`);
  if (alt["x-default"] !== alt.fr) fail(`${rel}: x-default should be the French page`);
  for (const k of ["fr", "en"]) {
    if (!alt[k]?.startsWith(site)) continue;
    const other = path.join(alt[k].slice(site.length), "index.html");
    if (!exists(other)) { fail(`${rel}: hreflang ${k} points at missing ${other}`); continue; }
    if (!read(other).includes(`hreflang="${lang}" href="${url}"`)) fail(`${other}: does not link back to ${url}`);
  }
}

checkPage("404.html", { index: false });
if (!/<meta name="robots" content="noindex/.test(read("404.html"))) fail("404.html must be noindex");

let pages = 0;
if (site) {
  if (!exists("sitemap.xml") || !exists("robots.txt")) fail("SITE_URL is set but sitemap.xml or robots.txt is missing");
  else {
    if (!read("robots.txt").includes(`Sitemap: ${site}sitemap.xml`)) fail("robots.txt does not name the sitemap at SITE_URL");
    for (const [, url] of read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)) {
      if (!url.startsWith(site)) { fail(`sitemap: ${url} is outside ${site}`); continue; }
      const rel = path.join(url.slice(site.length), "index.html");
      if (!exists(rel)) { fail(`sitemap: ${url} has no ${rel}`); continue; }
      checkPage(rel, { url, index: true });
      checkLanguages(rel, url);
      pages++;
    }
    if (pages < 10) fail(`sitemap lists only ${pages} pages`);
  }
} else {
  checkPage("index.html", { index: true });
}

if (problems.length) {
  console.error(`Build check failed (${problems.length}):\n  ` + problems.join("\n  "));
  process.exit(1);
}
console.log(`Build check passed: ${site ? `${pages} pages from the sitemap` : "home page"}, 404 page, links and structured data.`);
