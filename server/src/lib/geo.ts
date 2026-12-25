// IP address -> country, region, city and network, using the free DB-IP City Lite and ASN Lite
// databases (https://db-ip.com, CC BY 4.0). The place and network are kept with each visit; the
// address itself is kept for admins only and cleared after config.keepIpDays.
import fs from "node:fs";
import { BlockList, isIPv4 } from "node:net";
import maxmind, { type AsnResponse, type CityResponse, type Reader } from "maxmind";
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
let asnReader: Reader<AsnResponse> | null = null;
let tried = false;

export async function initGeo() {
  if (tried) return;
  tried = true;
  if (fs.existsSync(config.geoDb)) reader = await maxmind.open<CityResponse>(config.geoDb);
  else console.warn(`geo: ${config.geoDb} not found, visits will have no location`);
  if (fs.existsSync(config.asnDb)) asnReader = await maxmind.open<AsnResponse>(config.asnDb);
  else console.warn(`geo: ${config.asnDb} not found, visits will have no network`);
}

/** Addresses that never come from the internet: this machine, an office or home network, Docker. */
const LOCAL = new BlockList();
for (const [net, bits] of [["127.0.0.0", 8], ["10.0.0.0", 8], ["172.16.0.0", 12], ["192.168.0.0", 16], ["169.254.0.0", 16], ["100.64.0.0", 10]] as const)
  LOCAL.addSubnet(net, bits, "ipv4");
for (const [net, bits] of [["::1", 128], ["fc00::", 7], ["fe80::", 10]] as const) LOCAL.addSubnet(net, bits, "ipv6");

/** "::ffff:10.0.0.1" as the plain IPv4 address it is. */
export const plainIp = (ip: string) => ip.replace(/^::ffff:(?=\d+\.\d+\.\d+\.\d+$)/i, "");

/** True for a private or loopback address: a test from the office or a developer's machine. */
export function isLocal(ip: string) {
  const a = plainIp(ip);
  if (!maxmind.validate(a)) return false;
  return LOCAL.check(a, isIPv4(a) ? "ipv4" : "ipv6");
}

export type Network = { asn: number | null; network: string | null };

/** The network an address belongs to, e.g. { asn: 37705, network: "TOPNET" }. */
export function networkOf(ip: string): Network {
  const a = plainIp(ip);
  if (!asnReader || !maxmind.validate(a)) return { asn: null, network: null };
  const g = asnReader.get(a);
  return { asn: g?.autonomous_system_number ?? null, network: g?.autonomous_system_organization?.slice(0, 100) ?? null };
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
