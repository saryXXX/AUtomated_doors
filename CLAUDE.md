# Door e-commerce website

## Design and build standard
This project follows the **scroll-craft** skill (MIT, github.com/nateherkai/scroll-craft),
installed at `.claude/skills/scroll-craft/`. Project rules derived from it live in
`.claude/rules/` and load automatically:

| File | Covers |
|---|---|
| `01-design-floor.md` | Spacing, type, colour, depth, motion, states, refuse list: **every page** |
| `02-scroll-experience.md` | Brief, grammar, feeling curve, peak, signature move, fingerprint gate, hero depth |
| `03-assets-and-cost.md` | Own photos and footage only (no paid generation), local cutouts, encoding |
| `04-ecommerce-adaptation.md` | Where cinematic scroll stops: PDP, listings, cart, checkout |
| `05-verification.md` | Screenshot harness, mobile, reduced motion, honest reporting |

## Setup
```bash
node .claude/skills/scroll-craft/scripts/doctor.mjs
node .claude/skills/scroll-craft/scripts/workspace.mjs --ensure
```
The workspace is pinned by `.scrollcraft.json` to `./scrollcraft/`
(builds in `scrollcraft/builds/<name>/`, registry in `scrollcraft/FINGERPRINTS.md`).

## Non-negotiables
- Never edit `.claude/skills/scroll-craft/engine/*`. Bespoke behaviour lives in page code.
- Never invent product facts, prices, stats, ratings, or reviews.
- No paid or credit-based services (kie.ai removed). Build from the brand's own photos and footage only.
