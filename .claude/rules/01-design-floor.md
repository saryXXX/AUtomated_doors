# Design floor (applies to every page of the site)

Source: scroll-craft `references/taste.md`. These rules never flex, whatever the
aesthetic. Check them on the **rendered page**, not on intent.

## Spacing
- Use a 4px-base spacing scale (`--sc-1` … `--sc-11`). Never invent one-off values.
- More space **above** a heading than below it.
- Section padding and gutters are fluid; a phone must not inherit desktop padding.
- Group by proximity first. A border added to show two things are related means the spacing was wrong.
- Full-bleed media can go edge to edge. Text never does.

## Typography
- Two font families maximum: one display, one text.
- Tracking tightens as size grows. Display line-height 0.94–1.06, body 1.6.
- Body measure 45–75ch (default 62ch).
- Light text on a dark background: slightly more line-height, a little more tracking, one step more weight.
- `text-wrap: balance` on headings, `pretty` on body.
- Display text caps at about 6rem outside a real hero moment. Below about 700px, step the hero headline down one size.
- Don't default to Inter. Prefer Geist, Archivo, Outfit, Satoshi, Cabinet Grotesk, or the brand's own typeface.
- Only use a serif when the brand calls for one and you can say why it fits.
- Emphasis inside a headline uses italic or bold from the same family.

## Colour
- Six roles and one accent: canvas, surface, ink, ink-soft, accent, accent-ink. Keep the accent the same across the whole site.
- The exception: a page that hard-cuts between light and dark grounds may use one hue at two lightnesses.
- Secondary text is tinted from the palette, never flat grey. No pure `#000`.
- Contrast is measured on the render: body ≥ 4.5:1, large text ≥ 3:1, controls and focus rings ≥ 3:1.
- When you redefine `--sc-ink` on a subtree, also restate `color: var(--sc-ink)` there.
- Banned unless the brand asks for it:
  - the cream / brass / espresso "artisan" palette
  - violet-to-blue AI gradients
  - neon glow

## Text over images
- Never put a dark overlay over the full frame. Use a corner, band, or column scrim only where the text sits, or mask the image away from the text.
- A scrim is a **sibling** of the copy element, never a child or a `::before` on it.
- `<img>` always has `width` and `height`. In CSS, override both or neither.

## Depth
- Shadows have offset and blur and are tinted to the canvas. No zero-offset coloured halos.
- Other depth tools: 1px edge light, scale plus blur for distance, overlap, and grain at 4–5%.
- Three elevation levels maximum.

## Cards and layout
- Never build a page from a grid of identical icon + heading + text cards.
- Never nest cards, and never use three equal feature columns.
- No empty trailing grid cells.
- Use one corner-radius scale across the whole site.
- Product grids in the catalogue are the exception (see `04-ecommerce-adaptation.md`). They still need hierarchy, not a uniform tile wall.

## Motion
- Animate only `transform` and `opacity`, plus `clip-path` for wipes.
- Never use `transition: all`, and never animate width, height, top, left, margin, or padding.
- Never use `ease-in` on UI. Use `--sc-ease-out` (`cubic-bezier(0.23, 1, 0.32, 1)`).
- UI transitions stay under 300ms: hover 120–180ms, buttons 100–160ms.
- Never `scale(0)`. Enter from `scale(0.95)` plus `opacity: 0`.
- Press feedback: `scale(0.97)` or `translateY(1px)`. Stagger groups 30–80ms.
- Hover effects go only inside `(hover: hover) and (pointer: fine)`.
- With reduced motion, keep opacity changes and drop all movement.

## States and content
- Every interactive element has hover, focus-visible, active, and disabled states. Focus-visible is themed to the accent, with an offset.
- CTA labels are 1–3 words, fit on one line on desktop, and use one label per intent across the whole site (e.g. always "Request a quote", never also "Get in touch").
- Real copy, real names, real numbers. **No invented statistics, reviews, ratings, prices, stock levels, or delivery dates.**
- Style the browser surfaces too: selection colour, caret, focus ring, scrollbar, underline offset, and tabular numerals for prices and quantities.

## Refuse list
- **Visible text:** no em dashes; use a period, comma, colon, or parentheses. No filler verbs (elevate, seamless, unleash, next-gen, revolutionize, supercharge).
- **Hero:** no scroll cues or animated mouse icons. No eyebrow labels above every heading (at most one per three sections). No `01 / 06` section counters. No decorative text strips.
- **Fake content:** no gradient text. No div-built fake dashboards or screenshots. No text baked into generated images. No emoji used as icons.
- **Styling:** no custom cursors. No coloured `border-left` thicker than 1px.
- **Hero limits:** headline at most two lines, subtext at most 20 words, CTA visible without scrolling, at most four text elements.
- **Squint test:** blur the page. You should still be able to name the primary element, the secondary element, and the groups, in that order.
