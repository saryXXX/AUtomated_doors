import { asset } from "../lib/asset";
import { localize, type Bilingual, type Lang } from "../lib/lang";
import type { Industry } from "../types";

/** Sectors from the client brief (to-do.md §4D). Needs are general, not claims. French drafted, to be reviewed by GAAP. */
export const industryData: Bilingual<Industry, "name" | "need" | "detail">[] = [
  { id: "retail", image: asset("media/industries/retail"), recommended: ["sliding", "telescopic", "access-sensors"],
    name: { fr: "Commerce et grande distribution", en: "Retail and supermarkets" },
    need: { fr: "Un passage constant, des chariots, et une entrée qui garde la chaleur en hiver.", en: "Constant footfall, trolleys, and an entrance that stays warm in winter." },
    detail: { fr: "Portes coulissantes à deux vantaux de grande largeur, détection de présence à hauteur de chariot et modes nuit économes en énergie.", en: "Wide bi-parting sliding doors with presence sensing at trolley height and energy-saving night modes." } },
  { id: "malls", image: asset("media/industries/malls"), recommended: ["telescopic", "revolving", "sliding"],
    name: { fr: "Centres commerciaux", en: "Shopping malls" },
    need: { fr: "De grandes ouvertures qui font partie de l’architecture, ouvertes toute la journée.", en: "Large openings that read as architecture, open all day." },
    detail: { fr: "Entrées télescopiques et portes tambour qui gardent un passage large et dégagé, et une barrière contre les courants d’air.", en: "Telescopic and revolving entrances that keep a clear, generous opening and a draught seal." } },
  { id: "healthcare", image: asset("media/industries/healthcare"), recommended: ["hermetic", "swing", "access-sensors"],
    name: { fr: "Santé et hôpitaux", en: "Healthcare and hospitals" },
    need: { fr: "Hygiène, étanchéité à l’air et passage sans contact pour les lits et les fauteuils roulants.", en: "Hygiene, airtightness and touch-free passage for beds and wheelchairs." },
    detail: { fr: "Portes hermétiques pour les salles à atmosphère contrôlée, portes battantes et coulissantes à ouverture sans contact pour les services et les couloirs.", en: "Hermetic doors for controlled rooms, swing and sliding doors with touchless activation for wards and corridors." } },
  { id: "hospitality", image: asset("media/industries/hospitality"), recommended: ["revolving", "sliding", "operators"],
    name: { fr: "Hôtellerie", en: "Hotels and hospitality" },
    need: { fr: "Une première impression, un hall calme et une protection contre les intempéries.", en: "A first impression, a quiet lobby, and a seal against the weather." },
    detail: { fr: "Portes tambour et entrées coulissantes vitrées dessinées avec la façade, avec des opérateurs discrets.", en: "Revolving and glass sliding entrances detailed to the facade, with discreet operators." } },
  { id: "transport", image: asset("media/industries/transport"), recommended: ["telescopic", "sliding", "access-sensors"],
    name: { fr: "Aéroports et transports", en: "Airports and transportation" },
    need: { fr: "Du volume, des bagages, et une porte qui ne devient jamais un goulot d’étranglement.", en: "Volume, luggage, and a door that never becomes a bottleneck." },
    detail: { fr: "Portes coulissantes télescopiques à cycles intensifs, avec détection de sécurité redondante et options de surveillance à distance.", en: "High-cycle telescopic sliding doors with redundant safety sensing and remote monitoring options." } },
  { id: "offices", image: asset("media/industries/offices"), recommended: ["swing", "sliding", "access-sensors"],
    name: { fr: "Bureaux et sièges sociaux", en: "Corporate offices" },
    need: { fr: "Un accès contrôlé qui reste accueillant.", en: "Controlled access that still feels welcoming." },
    detail: { fr: "Portes coulissantes et battantes reliées aux lecteurs de badges, aux contacteurs à clé et à la gestion technique du bâtiment.", en: "Sliding and swing doors integrated with badge readers, key switches and building management." } },
  { id: "industrial", image: asset("media/industries/industrial"), recommended: ["industrial", "operators", "access-sensors"],
    name: { fr: "Sites industriels", en: "Industrial facilities" },
    need: { fr: "Rapidité, isolation et sécurité autour des véhicules et des personnes.", en: "Speed, insulation and safety around vehicles and people." },
    detail: { fr: "Portes industrielles rapides avec barrières immatérielles et activation par boucle d’induction.", en: "Fast-acting industrial doors with light curtains and induction-loop activation." } },
];

export const industriesIn = (l: Lang): Industry[] => localize(industryData, l);
export const industries = localize(industryData) as Industry[];

export const industryById = Object.fromEntries(industries.map((i) => [i.id, i])) as Record<Industry["id"], Industry>;
