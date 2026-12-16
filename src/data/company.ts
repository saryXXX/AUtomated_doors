/**
 * Company facts. PRODUCTION CONTENT ONLY.
 * Every null field is unknown and is hidden in the UI until filled in.
 * Do not put invented values here (see .claude/rules/01-design-floor.md).
 */
export const company = {
  /** Working wordmark until the real brand name and logo are supplied. */
  name: "Automatic Entrance Systems",
  shortName: "AES",
  isPlaceholderName: true,
  /** From the client brief: what the company does. */
  description: "Sale, installation and maintenance of automatic door systems for retail, healthcare, hospitality, transport, offices and industry.",
  email: null as string | null,
  phone: null as string | null,
  address: null as string | null,
  hours: null as string | null,
  social: [] as { label: string; href: string }[],
  currency: "EUR",
  locale: "en-GB",
};
