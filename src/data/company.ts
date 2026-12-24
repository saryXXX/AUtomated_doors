/**
 * Company facts. PRODUCTION CONTENT ONLY.
 * Every null field is unknown and is hidden in the UI until filled in.
 * Do not put invented values here (see .claude/rules/01-design-floor.md).
 *
 * Sources (public listings, Dec 2026, to be confirmed by GAAP): the company's Facebook page
 * "GAAP Portes Automatiques | Sousse" (facebook.com/GAAP.DOORS), Ween.tn and Barka.tn.
 * Only facts given by at least two of them are used. Not used because the listings disagree
 * or only one gives them: the exact map position, opening hours, a second mobile number.
 */
import { localize, type Lang } from "../lib/lang";

const companyData = {
  /** The brand as the company signs it. */
  name: "GAAP",
  /** The public trading name, used in page titles and search results. */
  fullName: "GAAP Portes Automatiques",
  /** As registered in the Ween.tn listing. */
  legalName: "General Agencement et Amenagement Professionel",
  shortName: "GAAP",
  /** Follows the name in the home page title. */
  tagline: { fr: "Portes automatiques à Sousse, Tunisie", en: "Automatic doors in Sousse, Tunisia" },
  isPlaceholderName: false,
  /** Facebook: "Fabrication, Ventes & installation des portes automatiques"; maintenance from the client brief. */
  description: {
    fr: "Fabrication, vente, installation et maintenance de portes automatiques à Sousse, en Tunisie, pour le commerce, la santé, l’hôtellerie, les transports, les bureaux et l’industrie.",
    en: "Manufacture, sale, installation and maintenance of automatic doors in Sousse, Tunisia, for retail, healthcare, hospitality, transport, offices and industry.",
  },
  email: null as string | null,
  phone: "+216 73 320 125",
  address: { fr: "Zone Industrielle Sidi Abdelhamid, 4000 Sousse, Tunisie", en: "Zone Industrielle Sidi Abdelhamid, 4000 Sousse, Tunisia" },
  /** The same address in parts, for search engines. */
  postal: { street: "Zone Industrielle Sidi Abdelhamid", postalCode: "4000", locality: "Sousse", country: "TN" },
  hours: null as string | null,
  social: [{ label: "Facebook", href: "https://www.facebook.com/GAAP.DOORS/" }] as { label: string; href: string }[],
  /** Demo catalogue prices are in euros until the real price list (in dinars, if so) is supplied. */
  currency: "EUR",
};

/** The company in one language (for the build, which writes both). */
export const companyIn = (l: Lang) => localize(companyData, l);
/** The company in the language of this page. */
export const company = localize(companyData);
