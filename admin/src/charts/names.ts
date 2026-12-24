/** Country and governorate names, kept apart from the map files so tables load without them. */
import { lang, t } from "../i18n";

/** Country names in the dashboard's language ("en", not "en-GB", keeps "St. Lucia" and the like as before). */
const regionName = new Intl.DisplayNames([lang], { type: "region" });
export const countryName = (code: string) => {
  if (!code || code === "??") return t("charts:unknown");
  try {
    return regionName.of(code) ?? code;
  } catch {
    return code;
  }
};

/** Tunisian governorates by ISO 3166-2 code (names as in geoBoundaries; proper names, the same in French and English). */
export const TN_NAMES: Record<string, string> = {
  "TN-11": "Tunis",
  "TN-12": "Ariana",
  "TN-13": "Ben Arous",
  "TN-14": "Manouba",
  "TN-21": "Nabeul",
  "TN-22": "Zaghouan",
  "TN-23": "Bizerte",
  "TN-31": "Béja",
  "TN-32": "Jendouba",
  "TN-33": "El Kef",
  "TN-34": "Siliana",
  "TN-41": "Kairouan",
  "TN-42": "Kasserine",
  "TN-43": "Sidi Bouzid",
  "TN-51": "Sousse",
  "TN-52": "Monastir",
  "TN-53": "Mahdia",
  "TN-61": "Sfax",
  "TN-71": "Gafsa",
  "TN-72": "Tozeur",
  "TN-73": "Kébili",
  "TN-81": "Gabès",
  "TN-82": "Médenine",
  "TN-83": "Tataouine"
};
