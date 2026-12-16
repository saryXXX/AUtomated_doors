# Applying scroll-craft to an e-commerce door site

scroll-craft is built for landing pages. This site also has to sell. These rules
decide where the cinematic layer stops.

## Where each layer applies
| Page type | scroll-craft process (rule 02) | Design floor (rule 01) |
|---|---|---|
| Home, collection landing, campaign, brand story | Yes: full process | Yes |
| Product detail page (PDP) | Hero/gallery only: one depth moment at most, then plain flow | Yes |
| Category / listing / search | No pinning, no scrub, no scroll-jacking | Yes |
| Cart, checkout, account, order status, forms | **None.** Speed and clarity only | Yes |
| Legal, shipping, returns, FAQ | None. Flow sections | Yes |

## Commerce rules
- Never let scroll effects delay or hide price, the add-to-cart or request-a-quote control, stock or lead time, or key specs.
- On a PDP, the buy control is visible without scrolling on desktop and phone.
- Checkout and cart have no parallax, no pinning, and no motion beyond UI feedback under 300ms.
- Product grids are allowed, unlike the "no card grids" rule, because a catalogue is a real collection. Each item still uses the same label schema: name, material, finish, size range, price. Labels state facts, not pitch.
- A selection the visitor makes (finish, size, handle, swing direction) carries through to the cart or quote request. It never resets at the CTA.
- Prices, quantities, and dimensions use tabular numerals and consistent units.
- A form without JavaScript must not fall back to GET with personal data in the URL. Never show success that didn't happen. "Quote request saved" is not "order placed".
- Performance: lazy-load below-the-fold media, cap image sizes, and pause offscreen animation. Scroll effects must not hurt listing or checkout speed.

## Good grammar fits for a door brand (still the user's call)
- **Gallery / catalog:** doors as objects in a walkable collection, with an index nav.
- **Split stage:** before and after, or old door against new door, collapsing to the winner.
- **Chaptered editorial:** craft, materials, and installation story.
- The door is a natural threshold subject: "outside becomes inside" is a valid spatial story. Don't reuse the same story on every page, though. The fingerprint gate applies between pages of this site too.
