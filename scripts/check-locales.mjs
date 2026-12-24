// Checks the interface text in src/locales before it ships:  node scripts/check-locales.mjs
// - French and English have the same keys, none empty;
// - every literal key the code asks for (t("…"), rich("…"), with useT("ns")) exists;
// - the copy rules hold: no em dashes in either language; in French, ’ not ' and the
//   no-break spaces before : ; ! ? (see src/locales/GLOSSARY.md).
import fs from "node:fs";
import path from "node:path";

// The app to check: src (the site, default) or admin/src (the dashboard).
const root = path.resolve(process.argv[2] || "src");
const dir = path.join(root, "locales");
const langs = ["fr", "en"];
const problems = [];
const fail = (m) => problems.push(m);

const flat = (o, pre = "", out = {}) => {
  for (const [k, v] of Object.entries(o)) typeof v === "object" ? flat(v, `${pre}${k}.`, out) : (out[pre + k] = v);
  return out;
};
const texts = Object.fromEntries(
  langs.map((l) => [l, Object.fromEntries(fs.readdirSync(path.join(dir, l)).filter((f) => f.endsWith(".json")).map((f) => [f.slice(0, -5), flat(JSON.parse(fs.readFileSync(path.join(dir, l, f), "utf8")))]))]),
);

for (const ns of new Set(langs.flatMap((l) => Object.keys(texts[l])))) {
  const [fr, en] = langs.map((l) => texts[l][ns]);
  if (!fr || !en) { fail(`${ns}.json exists in only one language`); continue; }
  for (const k of Object.keys(fr)) if (!(k in en)) fail(`en/${ns}.json is missing ${k}`);
  for (const k of Object.keys(en)) if (!(k in fr)) fail(`fr/${ns}.json is missing ${k}`);
  for (const l of langs)
    for (const [k, v] of Object.entries(texts[l][ns])) {
      const at = `${l}/${ns}.json ${k}`;
      if (!String(v).trim()) fail(`${at}: empty`);
      if (/\u2014/.test(v)) fail(`${at}: em dash`);
      if (l !== "fr") continue;
      if (v.includes("'")) fail(`${at}: straight apostrophe, use ’`);
      if (/[^\u202f\s][;!?]/.test(v.replace(/https?:\S+/g, "").replace(/\{\{[^}]*\}\}/g, "x"))) fail(`${at}: needs a narrow no-break space (U+202F) before ; ! ?`);
      if (/ [;!?:]/.test(v)) fail(`${at}: ordinary space before punctuation, use a no-break space`);
      if (/[^\u00a0\u202f\s]:(\s|$)/.test(v.replace(/<\/?\w+>/g, ""))) fail(`${at}: needs a no-break space (U+00A0) before :`);
    }
}

// Keys used in code: useT("ns") gives the namespace of plain keys in that file.
const plurals = (ns, key) => [`${key}`, `${key}_one`, `${key}_other`].some((k) => k in (texts.fr[ns] ?? {}));
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === "locales" ? [] : walk(path.join(d, e.name))) : /\.tsx?$/.test(e.name) ? [path.join(d, e.name)] : []));
let used = 0;
for (const file of walk(root)) {
  const src = fs.readFileSync(file, "utf8");
  const nsMatch = src.match(/useT\("([\w-]+)"\)/);
  const defaultNs = nsMatch ? nsMatch[1] : "common";
  for (const [, key] of src.matchAll(/\b(?:t|rich)\(\s*"([\w.:-]+)"/g)) {
    const [ns, k] = key.includes(":") ? key.split(":") : [defaultNs, key];
    used++;
    if (!texts.fr[ns]) fail(`${path.relative(root, file)}: namespace ${ns} does not exist (${key})`);
    else if (!plurals(ns, k)) fail(`${path.relative(root, file)}: missing text ${ns}:${k}`);
  }
}

if (problems.length) {
  console.error(`Text check failed (${problems.length}):\n  ` + problems.join("\n  "));
  process.exit(1);
}
console.log(`Text check passed: ${Object.keys(texts.fr).length} namespaces in both languages, ${used} keys used in code.`);
