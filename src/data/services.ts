import { localize, type Lang } from "../lib/lang";

/** What the company does, from the client brief. French drafted, to be reviewed by GAAP. */
export const serviceData = [
  { id: "sale", title: { fr: "Vente", en: "Sale" }, body: { fr: "Systèmes de portes automatiques, opérateurs, capteurs et contrôle d’accès, définis pour la baie et le bâtiment.", en: "Automatic door systems, operators, sensors and access control, specified for the opening and the building." } },
  { id: "installation", title: { fr: "Installation", en: "Installation" }, body: { fr: "Visite technique, pose et mise en service, pour que l’entrée fonctionne dès le jour de l’ouverture.", en: "Survey, fitting and commissioning, so the entrance works on the day it opens." } },
  { id: "maintenance", title: { fr: "Maintenance", en: "Maintenance" }, body: { fr: "Entretien planifié et réparations pour que chaque porte fonctionne en toute sécurité pendant des années.", en: "Planned servicing and repair to keep every door moving safely for years." } },
];

export const servicesIn = (l: Lang) => localize(serviceData, l);
export const services = localize(serviceData);
