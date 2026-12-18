# BRIEF: Automatic doors e-commerce site, home page

**Source of answers:** the client's written spec (`to-do.md`, 2026-12-15) and one reference photo.
Quotes below are verbatim from that spec. Anything marked **[authored]** is a decision taken
here because the spec does not cover it. It is not a client answer. No interview was run
beyond the spec.

## The eight topics

1. **Vibe.** "a premium international industrial technology brand"; "precision,
   sophistication, engineering, and trust". References (spec): "Apple's high-end
   product presentation", "Modern architectural and industrial design".
   [authored] Non-web references used for art direction: an airport terminal at
   first light; architectural monographs (large photo, small precise captions).
2. **Journey.** In spec order: cinematic door intro, then hero ("Movement, perfected."), then featured
   products, solutions by industry, why choose us, featured installations, technical
   expertise, and the call to action ("Let's open new possibilities.").
3. **Energy curve.** [authored] The intro is the loud moment. Products and industries
   are calm and browsable. Technical expertise is focused. The close is quiet and
   certain. The spec asks to "Avoid making the introduction unnecessarily long" and
   to avoid scroll hijacking, so outside the intro, scroll is never slowed.
4. **Feeling and the one moment.** "the visitor is physically entering the company's
   world through its automatic doors". The one moment: the doors opening.
5. **Something no other site does.** The spec's seed is the door intro itself.
   [authored] Signature move: **the doors behave like real doors.** The sensor LED
   wakes when the pointer comes near. Scroll slides the leaves apart with inertia
   and an operator speed profile while the camera holds completely still; they
   slide behind the fixed sidelites and the street reflection stays still while
   the glass moves. Only after they are fully open does the visitor take one
   gentle step forward, and the open entrance frames the hero.
   (A time-based opening with a deep zoom was tried and rejected the same day:
   "its zooming in not opening a door".)
   Revised 2026-12-15 after user feedback: "the door animations seems really
   unrealistic", "the image is sooo low quality", the etched sentence "is to be
   deleted", "make it open towards like some nice place really high res and
   quality images".
6. **Aesthetic range.** Premium-minimal and architectural editorial, with a warm
   neutral ground. The palette is the client's: cream `#F5F4F0`, sage `#B8C6B0`, and
   brass `#C7A77A`. The brand named these colours, so the cream-and-brass trap rule
   does not apply.
7. **One world or distinct scenes.** [authored] Distinct scenes. Only the intro is a
   continuous place (outside, through the door, inside). After it the page becomes
   a browsable shop. A whole-page worldflight would fight the e-commerce job.
8. **Assets.** One reference photo: a shopping-centre entrance with telescopic
   sliding doors, 645×430. That's too small for a sharp full-bleed hero, and its
   origin and licence are unknown, so it is a **demo asset** until replaced. No logo,
   no product photos, no company data. Paid generation is off by project rule.
   Since 2026-12-15 the intro no longer uses it: the doors are built in CSS and open
   onto a free 5588×3789 atrium photo (Pexels 2869215), with a mirrored Unsplash
   street as the glass reflection. Credits: `public/media/hero/CREDITS.md`. The
   atrium is stock, not the company's own work; replace it with a real install.
   Product and technical imagery is therefore drawn as precise SVG line drawings,
   the "Subtle technical diagrams" the spec asks for, never placeholder gradients.

## Journey (beats)
1. Arrival: closed doors, a brand moment
2. Entry: the doors part and you walk in (**peak**)
3. Promise: "Movement, perfected."
4. Range: what they sell
5. Fit: where it is used
6. Trust: why this company
7. Substance: the technology inside the door
8. Commitment: request a quotation

## Feeling curve
| # | Feeling | Caused by |
|---|---|---|
| 1 | Anticipation | Closed glass doors, light behind them, the sensor waking as the pointer nears |
| 2 | Awe (peak) | Panels part under the hand, the sentence splits, interior light floods out, the camera walks through |
| 3 | Confidence | Headline settles over the softened interior, nav arrives |
| 4 | Appetite | Product families travel sideways as drawn objects |
| 5 | Recognition | A big-type index of industries; their own sector is in the list |
| 6 | Trust | Dark ground, six plain commitments revealed one by one, no invented numbers |
| 7 | Understanding | A line drawing of an operator draws itself, callouts naming each component |
| 8 | Resolve | A quiet doorway outline and one action: Request a quotation |

**Peak sentence:** "the doors actually opened when I scrolled, and I walked into the mall."
**Tell-someone:** "It's the site where the entrance doors notice you and slide open as you scroll in."
**Authored silence:** the first viewport of the intro is deliberately still, with closed doors and only the
sensor moving. It is not dead scroll.

## Constraints carried from the spec
- Skip-intro control. No replay within a browser session. `prefers-reduced-motion` gets a static open-door composition.
- Never invent statistics, certifications, prices, contact details, or business information. Sample catalogue data is
  flagged `demo: true` and labelled as a demo catalogue in the UI.
- Two buying paths: standard products go to the cart, custom systems go to Request a quote.
- Spec items overridden by project rules, and why:
  - **The hero "subtle scroll indicator" is placed on the intro only.** There it does a job: the doors are closed
    and the visitor must learn that scrolling opens them. On the hero it would be decoration.
  - **The "Featured project installations" section is built but stays hidden** until real projects exist.
    Sample case studies would be invented business information.

## Grammar
**Filmic one-shot for the intro and hero only, then a shop.** The client's spec mandates a continuous door-opening
entrance, which is the filmic grammar's core shape. After the hero, the page becomes browsable commerce sections
(rule 04), so no single grammar governs the whole page. Why the other grammars lost:
- **Chaptered editorial:** it forbids the full-bleed hero the spec requires.
- **Live surface:** there is no running product to show.
- **Continuous world:** a whole-page worldflight would fight the shop.
- **Typographic poster:** the spec asks for imagery.
- **Gallery / catalog:** it shaped the product rail, but it cannot hold the door story.
- **Split stage:** there is no two-sided argument.
- **Rhythmic cutlist:** it bans `pin`, which the doors need.

## Score (home, desktop)
| Beat | Device | Span |
|---|---|---|
| Arrival, entry, promise (peak) | `pin` + scrub: layered photo planes, coded leaves, push-in | 3.0 vh (largest) |
| Range | `pan` rail, staggered settle | about 2.6 vh |
| Fit | `flow` + clip-path `reveal` per row, ground shift to surface | flow |
| Trust | `flow` with staggered entrance, hard cut to the dark ground | flow |
| Substance | `pin` with SVG line drawing scrubbed from scroll, accumulating brass marks | 2.5 vh |
| Commitment | scrubbed doorway that opens and holds | flow |

Total length is 12.9 vh on desktop. Pinned scenes are never adjacent.

## Verification (2026-12-15)
- **Harness:** desktop 1440×900, phone 390×844, compact 360×640 and reduced motion. No console errors, no
  failed requests, no horizontal overflow (lab/r2, r3, r3m).
- **Functional checks: 21 of 21 pass** (lab/flows):
  - skip intro, focus moved to the headline
  - no replay of the intro within a session
  - keyboard focus inside the pinned rail
  - filter and search
  - cart and drawer
  - quote prefill, validation, and the honest saved state (no personal data in the URL)
  - compare and wishlist
  - mega menu and Escape
  - 404 page
- **Fixed during verification:**
  - Component CSS was overriding Tailwind utilities (the desktop hamburger showed).
  - Inactive items in the technical list had low contrast.
  - On reduced motion, the door bands collided with the hero headline.
  - On a 360px phone, the wordmark wrapped to three lines.
  - On phones, the product rail sat flush against the screen edge.
  - Returning home in the same session replayed the intro (the router's scroll reset ran after the jump).
- **Feel check, done after the build, not cold:**
  - **Matches the brief:** anticipation, then awe (the doors part and you walk in), then confidence, appetite,
    recognition, trust, understanding, resolve.
  - **Weak spot:** at the walk-in the low-resolution photo is visibly soft. The blur hides it, but a high-resolution
    photo is needed for the hero to feel premium.
- **Not verified:**
  - a real iPhone or Android device (Safari backdrop-filter, touch scroll feel)
  - Lighthouse scores
  - screen-reader announcement order


## Revision 2026-12-15: cinematic entrance (user creative direction)
The user supplied a full direction ("Step into a world of seamless movement") and
added: "The light should act as the transition itself ... let the white light
gradually transform into the actual lighting and colors of the homepage hero."

Storyboard, one continuous scroll-driven shot (pin 3.2vh desktop, 2.4vh phone):
| Progress | Scene | On screen |
|---|---|---|
| on load (1.2s, time-based) | 01 First impression | Exposure fades up from dark, phrase "Engineering seamless movement.", mark on the operator cover, nav settles in |
| 0.01 to 0.08 | 01 to 02 | Phrase and skip step aside, sensor LED wakes |
| 0.04 to 0.42 | 02 Doors | Leaves glide open on the operator ease, reflections world-fixed, floor catches light |
| 0.10 to 0.50 | 03 Light | Interior glow, light shafts from the glass roof, dust motes, glass catches warm light |
| 0.36 to 0.66 | 04 Through | Entrance rushes past (near plane), atrium barely moves (far plane), baked motion blur, warm bloom swells to 0.94 |
| 0.62 to 0.88 | 05 Arrival | Bloom drifts up and thins into the skylight glow of the hero, which is the same atrium from inside; camera decelerates to rest |
| 0.74 to 0.98 | 05 Hero | Headline lines rise through masks, text, staggered CTAs, brass rule draws |

Copy note: "Engineering seamless movement." and "elevate experiences" are the
client's own words, kept verbatim although rule 01 lists "seamless" and
"elevate" as filler. Framer Motion was not added: GSAP already covers every
secondary motion, and a second animation library would add bundle weight for nothing.

## Revision 2026-12-16: rendered entrance film
User feedback, verbatim: "the sliding door animation iss too faded not realistic the bg image is even worse we dont give
the professional look the smoothness of the effects the lack of creativity is really present".

Diagnosis: CSS glass over a flat stock photo can never share light, reflection or parallax with it, and the bloom that hid
the join is what read as "faded". After the hero, the site had only thin line drawings.

Decision [authored]: one entrance was modelled to real proportions and path-traced locally with free tools
(`render/`, three.js in Chrome, CC0 Poly Haven materials). The same set supplies the opening, the 14 product pictures,
the technology shot and the close, so the whole site looks like one shoot. No paid service was used.
**These pictures are illustrative CG plus some stock photos, not installations by the company.**

### Score (supersedes the table above)
| Beat | Device | Span |
|---|---|---|
| Arrival, entry, promise (peak) | `pin` + scrubbed film: doors open, then the camera walks in to the hero | 3.4 vh desktop, 2.8 vh phone (largest) |
| Range | `pan` rail of large product pictures (native swipe on phone) | content length |
| Fit | index on a dark ground, pictures open from the centre like doors | flow |
| Trust | light ground, statement resolves word by word | flow |
| Substance | `pin` + scrubbed film along the operator, text in step with the part on screen | pinned |
| Commitment | short scrubbed close: the same entrance from an angle, doors opening beside one action | flow |

Three scrubbed acts is one over the usual limit of two. Accepted because the third is short, unpinned and 56 small frames,
and because returning to the same entrance, opening again, resolves the story it started.

**Signature move:** the doors notice the visitor. Moving the pointer towards them makes them start to part; moving away
lets them close. (The LED version of this is superseded.)
**Tell-someone:** "It's the site where the entrance doors notice you, then let you walk in."

### Verification (2026-12-16, production build through `vite preview`)
- 1440×900, 390×844, 360×640 and reduced motion: no console errors, no horizontal overflow. 1920×940 checked on the dev build.
- Shop flows: 21 of 21 pass. Every product panel comes into view with the Tab key.
- Scrolling the entrance film on the development PC: median frame 7 ms, 95th percentile 14 ms, one 70 ms spike.
- Fixed: rail focus scrolled panels away; late web fonts made pins end early; closing button over the doorway on phones;
  technology heading without backing in reduced motion on phones.
- Not verified: a real iPhone or Android device, a slow connection, Lighthouse, a screen reader.

### Revision 2026-12-16, after user feedback on the live site
- "the hoever animations seemed a bit laggy": the hover move had 26 film frames and could start before they were loaded.
  Those frames now load first, the move waits for them, and neighbouring frames are mixed, so about 240 images are drawn per opening.
- Phone catalogue could be scrolled past without being seen: it is now pinned, and scrolling down walks through all eight families.
  With reduced motion the families are listed one under another instead.
- "slow down the door shutting at Let's open new possibilities": the closing doors now run on time, not on scroll
  (4.2 s to open, 6 s to close), from 111 frames spaced evenly along their travel.
- "Solutions by industry ... like automated door get opened and closed": a rendered door pair (`render/leaves.js`) closes on one
  picture, the next appears behind the satin glass, and the leaves open onto it. On phones each sector has its own door.
- "it happenes ssooo quicly that we dont get to see the door animation": the industries section is now pinned (0.9 vh per sector
  on desktop, 0.75 on phones) and a door always completes its cycle. Scroll speed is never changed. This puts two pinned
  scenes (products, industries) next to each other, against the usual rule, at the user's request.
- "make sliightlyy faster and it gets starting when the user gets to that section": the closing doors open in 2.8 s (4 s to close),
  start when the section has arrived, and the section is pinned for 1.6 vh (at least 1500 px) so a brisk wheel still sees the opening. They no longer shut at the very bottom of the page. Desktop only;
  phones show the still picture.
- "make like an epic animation that like zoomz in and shows the doors in like a full 3d view with a 360 spin and with nice
  effects": the product rail is replaced by a turntable. One freestanding door per family (path-traced, `render/spin.js`,
  72 frames, illustrative models) zooms in, turns once around while it opens and closes, then passes the camera as the lights
  dip and the next one lights up. Pinned, 0.9 vh per family on desktop and 0.75 on phones. Drag turns the door by hand.
  Keyboard focus moves the stage to the focused family. Reduced motion shows the eight families as a plain picture list.
- "do smthing renovative something really cool and revolutioary with the menu bar", then "it shows the same things as the elements of
  the home page ... the others are like just blend no animation": the navigation is one street at dusk with six entrances, in the
  order of the six links (path-traced, `render/street.js`, 24 frames between entrances). Moving along the bar walks the camera
  down the street and each entrance opens on arrival: lobby, showroom, accessible door, loading bay, workshop, reception.
  The bar is a door header with a lit carriage on its track; the panel opens and closes with two glass leaves (0.7 s on purpose,
  never blocks a click). Phones drag the street to walk it. Enter opens, arrows walk the list, Escape returns.
  Reduced motion: no leaves, the picture changes at once. The places are illustrative, not the company's premises.

## Products, quote and compare pages (Dec 2026)

User request, verbatim: "now i need you to work on the rest of the pages image displays and animations like tthe products page i need it to have some nice pop up animation something 3d spinnig etc u can be creative abt it also do something creative with the request invoice page aswell as the comparaison page"

These are listing and form pages (rule 04), so no pinning, no scrub, no scroll-jacking. Motion is entrance, response to the visitor's own action, or a product they turn themselves.

- **Products (listing):** cards rise into place once as they scroll into view; when a filter changes, cards glide to their new places (GSAP Flip) and new ones pop in. On a mouse, a card leans toward the pointer and a light follows it across the picture. Every card has a "3D view" button: the picture grows out of the card into a studio where the product turns, works (doors open, sensor lights show) and can be dragged or turned with the arrow keys. Closing puts it back into its card. On phones the price and the next step stay pinned at the bottom of the popup.
- **Request a quote (form):** on wide screens the chosen family stands beside the form and turns in when the category changes; when the request is saved it turns and opens. Nothing is added on phones, so the form stays light. The saved message stays honest ("saved in this browser", not "sent").
- **Compare:** the compared products turn side by side at the same angle; dragging any of them turns all. "Show differences only" hides rows where every product agrees, and rows that agree step back in colour.
- **Assets:** six more turntable films rendered locally (single-leaf sliding door, swing door operator, presence safety sensor, safety light beam, key switch, program selector), so all 14 catalogue products have their own. No paid services.
- **Reduced motion:** no rise, Flip, lean, auto-turn or zoom; the popup fades, and every product still turns by drag or keys.
