// IP address -> country, region, city, using the free DB-IP City Lite database
// (https://db-ip.com, CC BY 4.0). The address is looked up and then dropped; only the place is kept.
import fs from "node:fs";
import maxmind, { type CityResponse, type Reader } from "maxmind";
import { config } from "../config.ts";

/** Tunisia's 24 governorates with their ISO 3166-2 codes, as the dashboard map uses them. */
export const TN_GOVERNORATES: Record<string, string> = {
  "TN-11": "Tunis", "TN-12": "Ariana", "TN-13": "Ben Arous", "TN-14": "Manouba",
  "TN-21": "Nabeul", "TN-22": "Zaghouan", "TN-23": "Bizerte",
  "TN-31": "Beja", "TN-32": "Jendouba", "TN-33": "Kef", "TN-34": "Siliana",
  "TN-41": "Kairouan", "TN-42": "Kasserine", "TN-43": "Sidi Bouzid",
  "TN-51": "Sousse", "TN-52": "Monastir", "TN-53": "Mahdia", "TN-61": "Sfax",
  "TN-71": "Gafsa", "TN-72": "Tozeur", "TN-73": "Kebili",
  "TN-81": "Gabes", "TN-82": "Medenine", "TN-83": "Tataouine",
};

const plain = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/\b(governorate|gouvernorat|wilayah|wilaya)\b/g, "")
    .replace(/\b(de|of|du|el|le|la)\b/g, "")
    .replace(/[^a-z]/g, "");

const byName = new Map(Object.entries(TN_GOVERNORATES).map(([code, name]) => [plain(name), code]));

/** Maps a governorate name as written by DB-IP (e.g. "Sfax Governorate", "Le Kef") to its code. */
export function tnGovernorate(name: string | undefined): string | null {
  if (!name) return null;
  return byName.get(plain(name)) ?? null;
}

let reader: Reader<CityResponse> | null = null;
let tried = false;

export async function initGeo() {
  if (tried) return;
  tried = true;
  if (!fs.existsSync(config.geoDb)) {
    console.warn(`geo: ${config.geoDb} not found, visits will have no location`);
    return;
  }
  reader = await maxmind.open<CityResponse>(config.geoDb);
}

export type Place = { country: string | null; region: string | null; city: string | null };

export function locate(ip: string): Place {
  const none = { country: null, region: null, city: null };
  if (!reader || !maxmind.validate(ip)) return none;
  const g = reader.get(ip);
  if (!g) return none;
  const country = g.country?.iso_code ?? null;
  const sub = g.subdivisions?.[0]?.names?.en;
  // Inside Tunisia the region is the governorate code, so the map can colour it. Elsewhere it is the name.
  const region = country === "TN" ? tnGovernorate(sub) : sub ?? null;
  return { country, region, city: g.city?.names?.en ?? null };
}
