import type { Category } from "../types";
import { localize, type Bilingual, type Lang } from "../lib/lang";

/** Product families from the client brief (to-do.md §4C). French drafted, to be reviewed by GAAP. */
export const categoryData: Bilingual<Category, "name" | "short">[] = [
  { id: "sliding", drawing: "sliding", name: { fr: "Portes coulissantes automatiques", en: "Automatic Sliding Doors" }, short: { fr: "Entrées vitrées à un ou deux vantaux pour un passage soutenu et constant.", en: "Bi-parting and single-leaf glass entrances for steady, heavy footfall." } },
  { id: "telescopic", drawing: "telescopic", name: { fr: "Portes coulissantes télescopiques", en: "Telescopic Sliding Doors" }, short: { fr: "Deux vantaux par côté pour un grand passage libre là où la paroi est étroite.", en: "Two leaves per side for a wide clear opening where the wall space is narrow." } },
  { id: "hermetic", drawing: "hermetic", name: { fr: "Portes hermétiques", en: "Hermetic Doors" }, short: { fr: "Portes étanches à l’air pour blocs opératoires, laboratoires et salles blanches.", en: "Airtight sealing doors for operating theatres, labs and clean rooms." } },
  { id: "swing", drawing: "swing", name: { fr: "Portes battantes automatiques", en: "Swing Automatic Doors" }, short: { fr: "Vantaux battants motorisés pour couloirs, bureaux et circulations accessibles.", en: "Powered swing leaves for corridors, offices and accessible routes." } },
  { id: "revolving", drawing: "revolving", name: { fr: "Portes tambour", en: "Revolving Doors" }, short: { fr: "Une séparation permanente entre l’intérieur et l’extérieur, avec un grand débit de passage.", en: "A constant seal between inside and outside, with high capacity." } },
  { id: "industrial", drawing: "industrial", name: { fr: "Portes industrielles automatiques", en: "Industrial Automatic Doors" }, short: { fr: "Portes rapides pour quais logistiques, ateliers de production et chambres froides.", en: "Fast-acting doors for logistics bays, production and cold stores." } },
  { id: "operators", drawing: "operator", name: { fr: "Opérateurs de portes automatiques", en: "Automatic Door Operators" }, short: { fr: "Les motorisations qui déplacent les vantaux\u00a0: moteur, réducteur, courroie et commande.", en: "The drive units that move the leaves: motor, gearbox, belt and control." } },
  { id: "access-sensors", drawing: "sensor", name: { fr: "Contrôle d’accès et capteurs", en: "Access Control & Sensors" }, short: { fr: "Radars et capteurs de présence, barrières de sécurité, contacteurs à clé et sélecteurs.", en: "Motion and presence sensors, safety beams, key switches and selectors." } },
];

export const categoriesIn = (l: Lang): Category[] => localize(categoryData, l);
export const categories = localize(categoryData) as Category[];

export const categoryById = Object.fromEntries(categories.map((c) => [c.id, c])) as Record<Category["id"], Category>;
