# Scroll-driven marketing pages (scroll-craft process)

When building or restyling a **marketing page** (home page, collection landing
page, campaign page, a "story" page for a door range, about page), invoke the
`scroll-craft` skill and follow `.claude/skills/scroll-craft/SKILL.md`. These are
the rules that must hold even when the full skill isn't loaded.

## Order of work (never skip ahead)
1. **Brief first.** Before generating anything, write `scrollcraft/builds/<name>/BRIEF.md`.
   - It covers the eight interview topics: vibe, journey, energy curve, feeling and the one memorable moment, a site-only idea, aesthetic range, one world vs distinct scenes, and existing assets.
   - Ask the user. Record their answers verbatim.
   - If the user explicitly delegates ("use your judgment"), mark the brief `Self-authored under explicit creative delegation`, separate evidence from assumptions, and proceed.
   - Never invent user quotes.
2. **Journey:** 4–7 beats. Each beat is a change in what the visitor knows or feels. Cut any section that serves no beat.
3. **Grammar:** pick one of the eight and obey its bans:
   - filmic one-shot
   - chaptered editorial
   - live surface
   - continuous world
   - typographic poster
   - gallery/catalog
   - split stage
   - rhythmic cutlist

   Never blend two. If you choose filmic one-shot, say why the other seven lost.
4. **Feeling curve before acts.** One line per act: the emotion, then what on screen causes it. No two adjacent acts with the same feeling.
5. **One peak.** It gets the asset budget, a quiet act before it, and the largest scroll span. A page with three peaks has none.
6. **Signature move.** One bespoke interaction coded in page-local JS off `--sc-p`. A kit parameter change doesn't count.
7. **Tell-someone sentence:** "It's the site where ___", filled with something that happened to the visitor, not the name of a technique.
8. **Fingerprint gate:** the plan must differ from **every** row in `scrollcraft/FINGERPRINTS.md` on at least 4 of these 6 dimensions:
   - grammar
   - nav
   - hero device
   - act shape
   - close
   - signature move

   If it fails, change the plan, never the registry. After shipping, append a row.

## Score rules
- At least four device families, and no family twice in a row.
- At most two `scrub` (video) acts per page.
- Avoid landing on 6–7 acts at about 13.7 viewport-heights. That's the old template fingerprint.
- Use 8–14 viewport-heights as a pacing guide for cinematic pages, not a quota. Never pad with empty pinning.
- Compress the administrative parts: specs, delivery, FAQ, and warranty are flow sections, not pinned acts.
- The ending resolves and holds. It never fades out or just turns into a footer.

## Hero depth (baseline for premium heroes)
- Plan independent planes before making assets: far background, midground, focal subject, near foreground, atmosphere, then type and controls.
- Write the layer contract and the opening, midpoint, and exit states.
- Planes move at visibly different rates, with occlusion. Several divs moving together count as one plane.
- Use a clean background plate (subject removed), genuine alpha cutouts, and shared contact anchors so the subject never floats.
- The headline stays fully readable. Pointer parallax is optional extra polish and never uses pointer lock.
- Art-direct the phone layout separately: crop, subject position, type size, layer order, and travel.
- Reduced motion keeps a complete static composition.
- Load all scene layers before swapping out the poster image. Never show a partial scene.

## Mechanism (this project: React + GSAP, per the client spec)
- The site is a React/TypeScript/Vite app, so **GSAP ScrollTrigger replaces the scroll-craft engine**. Don't mix the two.
  - The scroll-craft *process* (brief, feeling curve, peak, signature move, design floor, verification) still applies in full.
- Each scroll scene is a component that owns its timeline. Wrap it in `useGSAP` (from `@gsap/react`) so triggers are cleaned up on unmount.
  - Use `gsap.matchMedia()` for desktop, mobile, and reduced-motion variants.
- Animate `transform`, `opacity`, `clip-path`, and SVG `stroke-dashoffset` only.
- No smooth-scroll libraries (Lenis etc.) and no scroll hijacking. Native scroll speed is never changed.
- Business data lives in `src/data/`, never inside components. Components render semantic HTML; no page is generated from a config object.
- The `scrollcraft/builds/<name>/` folder holds the brief and verification shots, not the app source.
