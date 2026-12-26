---
# stimming-oqo6
title: 'Shader bench: tidy (shared bench helpers, spikes folder, stale seascape.js)'
status: completed
type: task
priority: normal
created_at: 2026-12-26T08:09:54Z
updated_at: 2026-12-26T08:15:42Z
parent: stimming-sluc
---

Plan step 9 (Tom, 2026-12-26).

- [x] One card list: BENCH in cards.js is the only one
- [x] Shared bench helpers: one pointer drag, one seeded random, one tone map import
- [x] spike-*.html into shaderbench/spikes/, links fixed
- [x] shared/seascape.js removed after a check that nothing imports it

## Summary of Changes

- One card list: `BENCH` in `cards.js` is the only one. The hand-written list went with All together (stimming-5kr3).
- `shaderbench/drag.js` (`dragOn(canvas, move)`): Caustics, Opal, Scene GI (both models), Wet ground and the sea card use it. The turn and tilt rates are the same. A lost release now ends the drag on all six. `tests/shaderbench-drag.test.mjs` holds it.
- The four trial pages are in `shaderbench/spikes/`; their imports and the four doc links follow.
- `shared/seascape.js` is removed: stale build output, no source, no import, never tracked.

## Left as it is

- Seeded random: `frame.js` `seeded()` is already the one shared generator (`ctx.random`). The three hashes in `explosionbench.js`, `skyfigs.js` and `surgebench.js` place fixed points; a change to them changes the pictures.
- Tone map: the GLSL cards already import `OUTPUT` from `shared/output.js`. The three.js cards set the renderer's own constant. The ACES matrices in `nukebench.js` and `surgebench.js` are part of approved Explosion looks.
- Drags that grab an object (Film's lamps, Lights, Jet exhaust, the diorama cards, Vehicles) keep their own code.
- No `nukes/` folder exists, so the Explosion card gets no link.
- Not seen in the pane: it was hidden, so no frame ran. The six cards' files load there without error.
