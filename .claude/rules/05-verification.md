# Verification before calling anything done

Source: scroll-craft `references/verify.md` and `approved-collection.md` §7.
A scroll page has no single state. "It should work" is not verification.

## Run the harness (any page with scroll effects)
```bash
npm i playwright-core                       # once, in the build folder
node .claude/skills/scroll-craft/scripts/serve.mjs --root <build> --port 4500
node .claude/skills/scroll-craft/scripts/shoot.mjs --url http://localhost:4500 --out lab/shots
node .claude/skills/scroll-craft/scripts/shoot.mjs --url http://localhost:4500 --out lab/mobile --width 390 --height 844
node .claude/skills/scroll-craft/scripts/shoot.mjs --url http://localhost:4500 --out lab/reduced --reduced-motion
```
- Fix every **dead scroll**, **frozen clip**, **cue that never peaks**, and **contrast failure**. Then shoot again.
- **Read `sheet.png` yourself.** The harness proves the page moves. It can't judge the composition.
- In automated browsers, disable or mock pointer lock and pointer capture.
- Only use `--lan` when testing on a real phone, and stop the server afterwards. It exposes the whole `--root` to the network.

## Manual checks
- **Hero states:** opening, at least one midpoint, and the exit, on desktop, a typical phone, and a compact phone (360×640).
- **Keyboard:** tab order and visible focus everywhere. Focus inside a horizontal rail brings its panel into view.
- **Errors and layout:** console errors, failed requests, broken images, links, and horizontal overflow.
- **Commerce flows:** exercise add-to-cart, option selection carry-through, quote and contact form validation, and no-JS form behaviour, using test data only.
- **Feel check:** scroll cold, write one word per act, then diff against the BRIEF.md curve. Where they disagree, the page is wrong, not the brief. The peak should be the biggest change with the most scroll room, and the ending should resolve.
- **Deployment package:** test the actual package at its real base URL, not the dev folder.

## Reporting
- Report what was verified **and what was not**. Headless Chrome doesn't reproduce a real iPhone's video decoder, autoplay policy, or Low Power Mode. Say so.
- If a mobile defect is reported, deploy `references/device-diag.html` next to the site in the first round, rather than guessing.
- Never reuse an earlier green result for a changed release.
