/**
 * The site's two languages. French is served at the site root, English under /en/.
 * The language is read from the address once, when the page loads: switching language
 * loads the other address, so it never changes while the app runs.
 */
export type Lang = "fr" | "en";
export const LANGS: Lang[] = ["fr", "en"];
export const DEFAULT_LANG: Lang = "fr";

/** Formatting locale for numbers and prices. */
export const LOCALES: Record<Lang, string> = { fr: "fr-FR", en: "en-GB" };
/** For link previews (og:locale). */
export const OG_LOCALES: Record<Lang, string> = { fr: "fr_FR", en: "en_GB" };

// import.meta.env and location are missing when the build config reads this file.
const BASE: string = import.meta.env?.BASE_URL ?? "/";

function detect(): Lang {
  if (typeof location === "undefined") return DEFAULT_LANG;
  const p = location.pathname;
  return p === `${BASE}en` || p.startsWith(`${BASE}en/`) ? "en" : "fr";
}

/** The language of this page. */
export const lang: Lang = detect();

/** The folder a language lives in, relative to the site's base: "" for French, "en/" for English. */
export const langPrefix = (l: Lang) => (l === DEFAULT_LANG ? "" : `${l}/`);

/** The router's basename for a language, e.g. "/" or "/en". */
export const routerBase = (l: Lang = lang) => (l === DEFAULT_LANG ? BASE : `${BASE}${l}`);

/**
 * The address of the page being viewed, in another language. Keeps the path inside the site,
 * the query and the anchor.
 */
export function hrefIn(to: Lang): string {
  const here = location.pathname.startsWith(BASE) ? location.pathname.slice(BASE.length) : "";
  const inner = lang === DEFAULT_LANG ? here : here.replace(new RegExp(`^${lang}(/|$)`), "");
  return `${BASE}${langPrefix(to)}${inner}${location.search}${location.hash}`;
}

/** A piece of text in both languages. */
export type L = { fr: string; en: string };

/** T with every { fr, en } pair replaced by one string. */
export type Localized<T> = T extends L
  ? string
  : T extends readonly (infer U)[]
    ? Localized<U>[]
    : T extends object
      ? { [K in keyof T]: Localized<T[K]> }
      : T;

const isL = (v: unknown): v is L =>
  !!v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === 2 && typeof (v as L).fr === "string" && typeof (v as L).en === "string";

/** Picks one language out of data that holds { fr, en } pairs, at any depth. */
export function localize<T>(v: T, l: Lang = lang): Localized<T> {
  if (isL(v)) return v[l] as Localized<T>;
  if (Array.isArray(v)) return v.map((x) => localize(x, l)) as Localized<T>;
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, localize(x, l)])) as Localized<T>;
  return v as Localized<T>;
}

/** T with the fields K given in both languages: how src/data writes its records. */
export type Bilingual<T, K extends keyof T> = Omit<T, K> & { [P in K]: L };
