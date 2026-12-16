# Assets: own photos and footage only, no paid generation

Source: scroll-craft `references/assets.md` and `worlds.md`, with paid generation removed.

## No paid services
- **This project doesn't use kie.ai or any other paid or credit-based generation service.** Don't install, call, or suggest one.
  - scroll-craft's `kie.mjs` script has been deleted on purpose. Skip every `kie.mjs` step in SKILL.md and assets.md.
- scroll-craft supports building from your own assets as a first-class route, not a fallback. Follow that route.
- If a scene can't be built from available assets, say what's missing, for example "a hero photo of the oak door in a doorway, shot straight on, with empty wall to the left". The user supplies it. Don't fake it.
- A shot that would need generated footage changes the plan instead. Choose a grammar or device that works with stills and layered cutouts, such as typographic poster, gallery/catalog, split stage, or `parallax` planes instead of `scrub` video.

## Real assets
- Inspect the brand's real logo, typefaces, product photos, and guidelines before designing. Open the files; filenames aren't proof.
- Brand guidelines are hard rules. If they forbid something, that wins over this skill.
- Never invent product facts: dimensions, materials, fire or security ratings, certifications, prices, lead times, or testimonials. If a fact is unknown, mark it as unknown.
- Default to a photographic world. Clay, low-poly, and claymation dioramas are banned unless the brand is genuinely illustrated.
- Never bake text into an image. All copy is real HTML.

## Preparing assets locally (free tools only)
- **Run the preflight first:** `node .claude/skills/scroll-craft/scripts/doctor.mjs`. Its warning about `KIE_AI_API_KEY` is expected; ignore it.
- **Layered hero:** cut planes from your own photos with local tools.
  - Make a clean background plate with the subject removed.
  - Make genuine alpha cutouts and keep shared contact anchors.
  - Inspect edges over light and dark backgrounds.
- **Your own footage:** measure and grade it, then encode for scrubbing with `scripts/encode.sh` (dense GOP, audio stripped), plus a separate `mobile` portrait encode. See "Real footage the client already has" in assets.md.
- **Delivery:** keep the originals. Ship optimized WebP/AVIF/MP4 with real alpha where needed.
- No audio on scrub clips. No autoplaying audio anywhere.
