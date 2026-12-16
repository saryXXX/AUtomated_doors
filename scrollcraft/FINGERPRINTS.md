# Fingerprints

Every site you build with **scroll-craft** gets one row here, appended after it
ships. The registry exists so your next build can prove it is a different page
rather than a re-skin of one you already made.

This file is **yours**. It starts empty on purpose: the gate is about not
repeating *yourself*, so it has nothing to say until you have built something.

The rules and the gate live in the skill's
`references/uniqueness.md`. Short version:

**A new build must differ from EVERY row below on at least 4 of the 6
dimensions.** Four against each row individually, not four on average across the
table. If a planned build fails, change the plan. Never edit a row to make room
for it.

The six dimensions are: **grammar**, **nav treatment**, **hero device**,
**act-sequence shape**, **close pattern**, **signature move**.

Dimension 6 is free, because a signature move is unique by definition. So the
gate really asks for three more out of the remaining five, and a build that
changes only grammar and world will fail it.

---

## The registry

| Build | Grammar | Nav treatment | Hero device | Act-sequence shape | Close pattern | Signature move | World | Port |
|---|---|---|---|---|---|---|---|---|

*(empty: your first build has nothing to clear, so build whatever the interview
points at. From the second onwards, this table is the constraint.)*

---

## What is taken

Add a bullet here whenever a build claims something a later build should avoid
reusing: a grammar, a nav treatment, a close pattern, a signature move, an
act-count-and-length band. The shared columns are what the next build inherits
as a constraint, so writing them down is the whole point.

Nothing is taken yet.

---

## Appending a row

After shipping, add one line to the table and one bullet to **What is taken** if
the build claimed something new. Fill every column. Say what the build shares
with existing rows.

Rows are append-only. A build that has been superseded stays in the table,
because the space it occupies is still occupied.

---

## Worked example

The skill's author kept a registry of twelve builds across eight page grammars.
If you want to see what a filled-in table looks like, and which shapes tend to
collide, read `EXAMPLES.md` in the scroll-craft repository. Treat it as
illustration only: those rows are somebody else's builds and they do **not**
constrain yours.
| home (door e-com) | Filmic one-shot intro, then shop sections | Transparent bar over the intro, solid after; mega menus; Request a quote in the bar | One photo split into planes; coded glass leaves part under scroll, then a push-in through the doorway | Pin+scrub intro (3.0vh) → pan rail → reveal index → dark flow → pinned SVG draw → doorway CTA; 6 scenes, 12.9vh | Sage ground, drawn doorway parts and holds open around one action | The doors sense the pointer (LED wakes, leaves crack open) and the etched sentence splits across both leaves | Real photo, technical line drawings | 4500 |
| home (door e-com), revision 2026-12-16 (replaces the row above on the same page, not a new build) | Filmic entrance, then shop sections | Light text over the film, solid bar after; mega menus | Path-traced film of one entrance: leaves slide open, camera walks in, headline on the oak wall | Pin+scrub film (3.4vh) → pan rail → dark index → word-by-word statement → pinned film → short closing film; 6 scenes | The same entrance from an angle, opening beside one action | Doors physically start to part when the pointer approaches, and close when it leaves | Path-traced architecture at dusk, CC0 materials | 4511 |
