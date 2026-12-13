# serieslab/

Workbench for series icons. `noindex`. The standard is in `docs/menu.md` (Series).

- `shots.html`: every shot, with a large stage and tilt, frame, line and Vistas colour knobs.
- `round2.html`: round 2 (stimming-hbp7): each series' live shot, then Tom's kept ones from `round2.js`, plus drafts for the proposed series (`DRAFT_SERIES`; placeholder colours). The shots join `SHOTS` on that page only. Picks are multi-select; Tom's saved picks are in `round2-picks.json`, the page's default. The drawing helpers are in `round2-kit.js`.
- `round3/`: round 3 (Tom, 2026-12-08: "develop up to 10 different icons for every rubric"): one file per series, new shots only, marked new on the sheet; `round3/check.mjs <key>` checks a file.
- `archive/round2-cut.js`, `archive/round3/`: the round-2 and round-3 shots Tom did not keep. `round2.html` shows them last, under Archive, where they can still be picked.
- `blocks.html`: single-block icons kept for later.
- `series.html?s=<key>`: a series page mock for any series in `series.json` (Tom, 2026-12-13). It wears the page chrome (`shared/pagechrome.js`), not the kit header, as a real series page would. Science Fields (`?s=science`) has its name and six rubrics as overrides in the page. Toys sit in a grid in the left column and come in out of grainy blur, as the annex parts do; the series switch stands in the page head; on a wide screen the toys scroll in their column, not the page, and the page lands as one entrance; a rubric is a ledger line (name, dotted leader, note). No counters. On a wide screen the dial TV (`shared/menu/crt.js`, soft shape) lies behind the page as a soft round blob toward the bottom right, and plays the toy under the pointer or focus. Each tile paints its static icon (`shared/menu/icons/static/`) from the first frame, then swaps in the live icon in idle time or when in hand; with no static icon it shows the menu still, and with no still the toy's first letter. The page asks only for icons and stills that the two `index.json` lists name. Data that fails to load shows one quiet line; without WebGL the TV shows the still alone. `science.html` redirects there. The menu and the data are unchanged. Bean `stimming-scpg`.
- The rejected directions (`places`, `systems`, `funk`, `iso` pages) were deleted on 2026-12-08 (Tom, question C). Do not propose neutral geometric or line icon systems.
- The page has the kit header: `../accesslab/desk.css` tokens, one bar with the directions as words, a facts line and More.
- A series icon draws the idea of the series, never one of its toys.
- Controls are the real Signal Stim `sg-` parts from `shared/signal.css`, 44 px tall, inside `.sg-ui`. Never a hand copy (`DESIGN.md`, The Lab Voice Rule).
