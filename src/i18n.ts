/**
 * Interface text in French and English, from src/locales/<lang>/<namespace>.json.
 *
 * The language is fixed for the life of the page (see lib/lang.ts), so this needs no state:
 * t() is a plain lookup. The JSON follows i18next's format ({{name}} placeholders, _one/_other
 * plurals), so moving to i18next later changes no text file.
 *
 * Both languages are bundled (a few kB), so the first paint never waits for a download.
 * Business content (families, industries, products) is localised in src/data instead.
 */
import { Fragment, createElement, type ReactNode } from "react";
import { lang, LOCALES, type Lang } from "./lib/lang";

type Tree = { [key: string]: string | Tree };
type Vars = Record<string, string | number>;

const files = import.meta.glob<Tree>("./locales/*/*.json", { eager: true, import: "default" });
const resources: Partial<Record<Lang, Record<string, Tree>>> = {};
for (const [file, tree] of Object.entries(files)) {
  const [, l, ns] = file.match(/locales\/(\w+)\/([\w-]+)\.json$/)!;
  (resources[l as Lang] ??= {})[ns] = tree;
}

const plural = new Intl.PluralRules(LOCALES[lang]);

function lookup(ns: string, key: string): string | undefined {
  let at: string | Tree | undefined = resources[lang]?.[ns];
  for (const part of key.split(".")) at = typeof at === "object" ? at[part] : undefined;
  return typeof at === "string" ? at : undefined;
}

/**
 * The text for "key" or "namespace:key" (dots walk into the JSON). {{name}} is replaced from
 * vars; with a numeric `count`, "key_one" / "key_other" are tried first. A missing text is
 * logged as an error and shows its key, so it is found, never hidden.
 */
export function t(key: string, vars?: Vars, ns = "common"): string {
  const [n, k] = key.includes(":") ? (key.split(":", 2) as [string, string]) : [ns, key];
  const count = vars?.count;
  const found = (typeof count === "number" ? lookup(n, `${k}_${plural.select(count)}`) ?? lookup(n, `${k}_other`) : undefined) ?? lookup(n, k);
  if (found === undefined) {
    console.error(`Missing text: ${lang} ${n}:${k}`);
    return k;
  }
  return vars ? found.replace(/\{\{\s*(\w+)\s*\}\}/g, (m, v: string) => (v in vars ? String(vars[v]) : m)) : found;
}

/**
 * Text with markup inside it, e.g. "Call <phone>{{number}}</phone> today": each <tag>…</tag>
 * is rendered by the function given for it, so a sentence stays whole for the translator.
 */
export function rich(key: string, tags: Record<string, (inner: string) => ReactNode>, vars?: Vars, ns = "common"): ReactNode {
  const text = t(key, vars, ns);
  const parts: ReactNode[] = [];
  const re = /<(\w+)>(.*?)<\/\1>/g;
  let last = 0;
  for (let m: RegExpExecArray | null; (m = re.exec(text)); last = re.lastIndex) {
    parts.push(text.slice(last, m.index));
    parts.push(tags[m[1]] ? tags[m[1]](m[2]) : m[2]);
  }
  parts.push(text.slice(last));
  return createElement(Fragment, null, ...parts.map((p, i) => createElement(Fragment, { key: i }, p)));
}

/** t() and rich() for one namespace, for use in a component: const { t } = useT("home"). */
export function useT(ns: string) {
  return {
    t: (key: string, vars?: Vars) => t(key, vars, ns),
    rich: (key: string, tags: Record<string, (inner: string) => ReactNode>, vars?: Vars) => rich(key, tags, vars, ns),
  };
}

if (typeof document !== "undefined") document.documentElement.lang = lang;
