/**
 * The dashboard in French or English, from admin/src/locales/<lang>/<namespace>.json.
 * French by default; the choice is kept on this device (localStorage) and switching reloads,
 * so the language never changes while the app runs and t() is a plain lookup.
 * Same format as the site's src/i18n.ts ({{name}}, key_one / key_other, <tag>…</tag> via rich()).
 */
import { Fragment, createElement, type ReactNode } from "react";

export type Lang = "fr" | "en";
const KEY = "gaap-admin-lang";
const stored = (() => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
})();
export const lang: Lang = stored === "en" ? "en" : "fr";
export const locale = lang === "fr" ? "fr-FR" : "en-GB";

/** Switches the dashboard's language and reloads it. */
export function setLang(l: Lang) {
  try {
    localStorage.setItem(KEY, l);
  } catch {
    /* private mode: the switch lasts this page only */
  }
  location.reload();
}

type Tree = { [key: string]: string | Tree };
type Vars = Record<string, string | number>;
const files = import.meta.glob<Tree>("./locales/*/*.json", { eager: true, import: "default" });
const resources: Partial<Record<Lang, Record<string, Tree>>> = {};
for (const [file, tree] of Object.entries(files)) {
  const [, l, ns] = file.match(/locales\/(\w+)\/([\w-]+)\.json$/)!;
  (resources[l as Lang] ??= {})[ns] = tree;
}
const plural = new Intl.PluralRules(locale);

function lookup(ns: string, key: string): string | undefined {
  let at: string | Tree | undefined = resources[lang]?.[ns];
  for (const part of key.split(".")) at = typeof at === "object" ? at[part] : undefined;
  return typeof at === "string" ? at : undefined;
}

/** "key" or "namespace:key"; {{name}} from vars; with a numeric count, key_one / key_other first. */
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

/** Text with markup inside, e.g. "Saved <link>open</link>": each <tag>…</tag> is rendered by tags[tag]. */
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

/** t() and rich() for one namespace: const { t } = useT("requests"). */
export function useT(ns: string) {
  return {
    t: (key: string, vars?: Vars) => t(key, vars, ns),
    rich: (key: string, tags: Record<string, (inner: string) => ReactNode>, vars?: Vars) => rich(key, tags, vars, ns),
  };
}

document.documentElement.lang = lang;
