import { localize, type Lang } from "../lib/lang";

/** Selling points from the client brief. No counters: no verified figures exist. French drafted, to be reviewed by GAAP. */
export const whyUsData = [
  { title: { fr: "Automatisation intelligente", en: "Intelligent automation" }, body: { fr: "Capteurs, commandes et modes de fonctionnement réglés selon l’usage réel de l’entrée, de l’heure de pointe à la fermeture de nuit.", en: "Sensors, controllers and operating modes set up for how the entrance is actually used, from rush hour to night lock." } },
  { title: { fr: "Composants de qualité", en: "High-quality components" }, body: { fr: "Opérateurs, profilés et vitrages choisis pour des cycles quotidiens constants, pas pour la brochure.", en: "Operators, profiles and glazing chosen for constant daily cycles, not for the brochure." } },
  { title: { fr: "Efficacité énergétique", en: "Energy efficiency" }, body: { fr: "Des portes qui ne s’ouvrent qu’aussi largement et aussi longtemps que nécessaire, pour garder l’air chauffé ou climatisé à l’intérieur.", en: "Doors that open only as wide and as long as needed, so heated or cooled air stays inside." } },
  { title: { fr: "Sécurité et accessibilité", en: "Safety and accessibility" }, body: { fr: "Détection de présence, barrières de sécurité et modes basse énergie\u00a0: chaque visiteur passe sans hésiter.", en: "Presence sensing, safety beams and low-energy modes so every visitor passes without hesitation." } },
  { title: { fr: "Installation professionnelle", en: "Professional installation" }, body: { fr: "Visite technique, pose et mise en service par des techniciens qui installent des portes automatiques tous les jours.", en: "Survey, fitting and commissioning by technicians who install automatic doors every day." } },
  { title: { fr: "Maintenance et assistance", en: "Maintenance and support" }, body: { fr: "Entretien planifié et réparations pour que l’entrée fonctionne longtemps après la livraison.", en: "Planned servicing and repair to keep the entrance moving long after handover." } },
];

export const whyUsStatementData = {
  fr: "Une entrée s’ouvre des centaines de fois par jour. Elle doit fonctionner à chaque fois, pour tout le monde, pendant des années.",
  en: "An entrance opens hundreds of times a day. It has to work every time, for everyone, for years.",
};

export const whyUsIn = (l: Lang) => localize(whyUsData, l);
export const whyUs = localize(whyUsData);
export const whyUsStatement = localize(whyUsStatementData);
