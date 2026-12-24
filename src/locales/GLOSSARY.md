# French and English copy: glossary and rules

The French text was drafted by Claude and **must be reviewed by GAAP** before launch.
Interface copy lives in `src/locales/{fr,en}/<namespace>.json`, one namespace per page or
area, plus `common` for the header, footer, cart drawer and shared labels.
Business content (product families, industries, solutions, services, company lines) lives in
`src/data/*.ts` as `{ fr, en }` pairs. Product text comes from the dashboard (`nameFr`, ...).

## Rules (both languages)
- Formal "vous" throughout. Never "tu".
- One label per intent across the whole site. The quote CTA is always "Demander un devis".
- CTA labels: 1 to 3 words, one line on desktop.
- No em dashes. Use a period, comma, colon or parentheses.
- No filler verbs (FR: sublimer, révolutionner, booster, propulser; EN: elevate, seamless, unleash).
- No invented facts, figures, prices, ratings or reviews.
- French typography:
  - Apostrophe: ’ (U+2019), never '.
  - Narrow no-break space (U+202F) before ? ! ; and inside « » quotes; no-break space (U+00A0) before :.
  - Quotes: « … ».
  - Accented capitals are kept: À propos, État.
- Headlines in sentence case in both languages.

## Terms
| English | Français |
|---|---|
| Request a quote | Demander un devis |
| quote, quotation | devis |
| priced by quotation | sur devis |
| automatic door | porte automatique |
| door system | système de porte |
| entrance | entrée |
| opening (the hole in the wall) | baie, ouverture |
| leaf / leaves | vantail / vantaux |
| sliding door | porte coulissante |
| bi-parting | à deux vantaux |
| single-leaf | à un vantail |
| telescopic | télescopique |
| hermetic door | porte hermétique |
| swing door | porte battante |
| revolving door | porte tambour |
| high-speed roll door | porte rapide à enroulement |
| industrial door | porte industrielle |
| operator (drive unit) | opérateur |
| sensor | capteur |
| motion sensor (radar) | radar de détection de mouvement |
| presence sensor | capteur de présence |
| safety light beam | barrière de sécurité photoélectrique |
| key switch | contacteur à clé |
| program selector | sélecteur de programme |
| access control | contrôle d’accès |
| sidelight (fixed glass) | partie fixe latérale |
| glazing | vitrage |
| laminated safety glass | verre feuilleté de sécurité |
| frame, profile | cadre, profilé |
| anodised / powder-coated | anodisé / thermolaqué |
| survey (site visit) | visite technique |
| fitting, commissioning | pose, mise en service |
| maintenance, servicing | maintenance, entretien |
| footfall, traffic | passage, flux |
| Specifications | Caractéristiques |
| Products | Produits |
| Solutions | Solutions |
| Industries | Secteurs |
| About us | À propos |
| Contact | Contact |
| Cart | Panier |
| Wishlist | Favoris |
| Compare | Comparer |
| Search | Rechercher |
| Demo catalogue | Catalogue de démonstration |
| Add to cart | Ajouter au panier |
| Skip to content | Aller au contenu |
