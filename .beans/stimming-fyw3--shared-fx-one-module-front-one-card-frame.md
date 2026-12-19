---
# stimming-fyw3
title: 'Shared FX: one module front, one card frame'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-19T11:44:05Z
updated_at: 2026-12-19T12:57:41Z
parent: stimming-vmj5
---

Tom, 2026-12-19: "I am noticing divergence and not quite clean modularization and set up of our shared fx cards".

Plan approved by Tom, 2026-12-19: docs/plans/fx-front.md. Steps 1 to 3 (beans and docs, card frame and guard test, Film end to end) run here. Steps 4 to 8 get their own beans.

- [x] 1 Beans and docs
- [x] 2 Card frame, families, Compare pickers, Toys tab data
- [x] 2 tests/fx-standard.test.mjs with a shrinking exceptions list
- [x] 2 fxHash the same on every still card
- [ ] Tom looks at the frame
- [ ] 3 Film: one front, one card, stocks, weave, flicker, sensors, Bulb, Expose in the module
- [ ] 3 Pilots: Star Chart, Planetarium, Deep Field, Flare stack
- [ ] Tom looks at Film

Found, not fixed: `tests/devwires.test.mjs` fails on `main` too. `glow.neon` fixes `falloff`, which has no Dev row. Step 4 (stimming-ntro) gives Glow's front a `falloff` row.

Sonder, 2026-12-19: its picture chain (stimming-um9j) builds on `film-tsl.ts` and `bokeh-tsl.ts`. Step 3 edits `film-tsl.ts`: additions only, off by default, the present calls unchanged. Waiting for Tom, not started there: `wetglass-tsl.ts` and a `backend` hook in `wetglass-sim.ts`.

## Lab check, 2026-12-19

Old lab (204d14379) against the new frame, 1280 x 800, in the Browser pane:
- 22 still cards give the same fxHash. Three post, Camera, Film WebGL and Ocean match with a fixed seed. Screen GI, Screen reflections and Fire match by eye: their hash changes on each load in the old lab too.
- Split, reset, the Toys tab, the picker, Play, Step, Gust, the opal drag, All together and All checks work. No console error.
- 375 x 812 and 812 x 375: no overflow.

Faults that were on main before, fixed here:
- Jet exhaust did not load since 2026-12-14: the craft became a model file. The bench now loads it, and one three.js version serves it.
- Flash guard showed no difference. Direct3D folds 0 / 0 to 1, and an odd canvas height blurs past the middle row. The card now opens on its broken test card.

For step 5: Fog volume at Density 1 is nearly the same as at 0 on the night sea scene.
