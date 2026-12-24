import type { CategoryId } from "../types";
import { localize, type L, type Lang } from "../lib/lang";

export type Need = { id: string; title: string; body: string; families: CategoryId[]; picture: string };

/** Solutions by need. General engineering statements, no performance claims. French drafted, to be reviewed by GAAP. */
export const needData: (Omit<Need, "title" | "body"> & { title: L; body: L })[] = [
  { id: "accessibility", families: ["sliding", "swing", "access-sensors"], picture: "swing-door-operator-set",
    title: { fr: "Entrées accessibles", en: "Accessible entrances" },
    body: { fr: "Ouverture sans contact, modes battants basse énergie et largeurs de passage dégagées\u00a0: chaque visiteur, en fauteuil roulant, avec une poussette ou un chariot, passe sans effort.", en: "Touch-free opening, low-energy swing modes and clear widths so every visitor, with a wheelchair, pram or trolley, passes without effort." } },
  { id: "energy", families: ["revolving", "telescopic", "operators"], picture: "three-wing-revolving-door",
    title: { fr: "Entrées économes en énergie", en: "Energy-conscious entrances" },
    body: { fr: "N’ouvrir qu’aussi largement et aussi longtemps que le passage l’exige, et fermer de façon étanche, pour garder l’air chauffé ou climatisé à l’intérieur.", en: "Opening only as wide and as long as traffic needs, and sealing tightly when closed, to keep conditioned air inside." } },
  { id: "hygiene", families: ["hermetic", "access-sensors"], picture: "hermetic-sliding-door",
    title: { fr: "Salles hygiéniques et contrôlées", en: "Hygienic and controlled rooms" },
    body: { fr: "Portes étanches à l’air, aux surfaces faciles à nettoyer et à ouverture sans contact, pour blocs opératoires, laboratoires et salles blanches.", en: "Airtight sealing doors with cleanable surfaces and touchless activation for theatres, labs and clean rooms." } },
  { id: "security", families: ["access-sensors", "sliding", "swing"], picture: "key-switch",
    title: { fr: "Sécurité et contrôle d’accès", en: "Security and access control" },
    body: { fr: "Des portes qui s’ouvrent pour les bonnes personnes au bon moment, reliées aux lecteurs de badges, aux contacteurs à clé et aux systèmes du bâtiment.", en: "Doors that open for the right people at the right time, integrated with badge readers, key switches and building systems." } },
  { id: "traffic", families: ["telescopic", "sliding", "revolving"], picture: "telescopic-bi-parting-door",
    title: { fr: "Entrées à fort passage", en: "High-traffic entrances" },
    body: { fr: "De larges passages libres et des opérateurs robustes pour les centres commerciaux, les gares et les aéroports, là où la porte ne doit jamais ralentir le flux.", en: "Wide clear openings and robust operators for malls, stations and airports where the door must never be the bottleneck." } },
  { id: "retrofit", families: ["operators", "access-sensors"], picture: "sliding-door-operator",
    title: { fr: "Rénovation et modernisation", en: "Retrofit and modernisation" },
    body: { fr: "Nouveaux opérateurs, capteurs et commandes pour les portes existantes\u00a0: une entrée se modernise sans remplacer tout le système.", en: "New operators, sensors and controls for existing doors, so an entrance can be upgraded without replacing the whole system." } },
];

export const needsIn = (l: Lang): Need[] => localize(needData, l);
export const needs = localize(needData) as Need[];
