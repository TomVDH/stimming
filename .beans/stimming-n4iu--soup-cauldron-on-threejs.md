---
# stimming-n4iu
title: Soup cauldron on three.js
status: in-progress
type: feature
priority: normal
created_at: 2026-11-30T01:58:11Z
updated_at: 2026-11-30T07:13:44Z
---

Rebuild the Soup cauldron on three.js 0.186.1 per docs/plans/cauldron-three.md (Tom approved 2026-11-29): it no longer loads on Windows, and Tom wants it scalable, modular and on every platform.

## Plan 1: docs/plans/cauldron-three-base.md
- [x] Task 1: reference stills of every kind, raw and cooked, and the pot
- [x] Task 2: the TypeScript toy and next.html
- [x] Task 3: stage maths with tests
- [x] Task 4: renderer, camera and loop
- [x] Task 5: room, pot and still soup (Tom: good, 2026-11-29)
- [x] Task 6: Windows check, base (Tom: Chromium loads; Zen froze on WebGPU, loads on WebGL2, now its default)
- [x] Task 7: the fire (Tom: good, 2026-11-29)
- [x] Task 8: docs (done 2026-11-29); the timed Windows check with the fire moves to plan 2

## Plan 1 review (2026-11-29)
Fresh review: two Important fixed (the solver compiles before the first frame; a failed start shows a message). Deferred minors: fire fog off, one lamp direction, resize flash and DPR watch, If for the smoke taps, one step constant, probe() disposal, dispose on pagehide, a warning on the frame-clock cast.

## Plan 2 progress (2026-11-29)
- [x] Tint queue, flow, drain (tested)
- [x] Dye field and ripples on the GPU (probed on WebGPU and WebGL2)
- [x] Stand-in input: drag stirs, click splashes (Shift fat, Alt glitter)
- [x] Surface and core look (Tom: looks good, 2026-11-30)
- [x] Films: fat, glitter, skin (Tom: looks good, 2026-11-30)
- [ ] Drain wired; docs; review

## Rebuild while Tom was away (2026-11-29)
- [x] Films, drain and fill, tide line
- [x] Bar and tray, throwing, bodies (tested), paddle, sound
- [x] All 53 kind models (six parallel batches), reviewed in next.html?things
- [x] Every kind's behaviour (acts.ts, tested), taps, flashes, droplets
- [x] fresh.html staged: today's full page running the new build
- [x] Fresh review of the wiring; fixes (2 Critical and 8 Important fixed)
- [x] Tom: verdict on the looks (good, ready: 2026-11-30)
- [ ] Windows timing check
- [x] The swap: fresh.html to index.html, index.html to legacy.html (Tom, 2026-11-29)

## Soup of the Night (Tom, 2026-11-29)
- [x] 30 recipes, a nightly pick by local date, the recipe check (tested)
- [x] The chalk card, the reveal (colour, rim light, steam spiral), Served kept for the night

- [x] Tray strips: each thing's top to the tile's upper left, face to the viewer; egg, shrimp and dumpling baked (Tom, 2026-11-29)

- [x] Tray strips for the liquids: a corked glass vial of each (Tom, 2026-11-29)

- [x] Toss: + Ingredients lobs from below the screen with a whoosh and a landing shadow; hold for more (Tom, 2026-11-29)
- [x] Tip: Throw out tips the pot and pours the soup onto the fire (Tom, 2026-11-29)

- [x] The ladle rests on the rim: grab it to stir; a click throws; the + Ingredients button is gone, T stays (Tom, 2026-11-29)

- [x] Signed off by Tom (2026-11-30); the menu step is stimming-pizz

- [x] Soup of the Night text: bare words, no box (Tom, 2026-11-30)
