---
# stimming-fyw3
title: 'Shared FX: one module front, one card frame'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-19T11:44:05Z
updated_at: 2026-12-19T12:12:30Z
parent: stimming-vmj5
---

Tom, 2026-12-19: "I am noticing divergence and not quite clean modularization and set up of our shared fx cards".

Plan approved by Tom, 2026-12-19: docs/plans/fx-front.md. Steps 1 to 3 (beans and docs, card frame and guard test, Film end to end) run here. Steps 4 to 8 get their own beans.

- [x] 1 Beans and docs
- [x] 2 Card frame, families, Compare pickers, Toys tab data
- [x] 2 tests/fx-standard.test.mjs with a shrinking exceptions list
- [ ] 2 fxHash the same on every still card
- [ ] Tom looks at the frame
- [ ] 3 Film: one front, one card, stocks, weave, flicker, sensors, Bulb, Expose in the module
- [ ] 3 Pilots: Star Chart, Planetarium, Deep Field, Flare stack
- [ ] Tom looks at Film

Found, not fixed: `tests/devwires.test.mjs` fails on `main` too. `glow.neon` fixes `falloff`, which has no Dev row. Step 4 (stimming-ntro) gives Glow's front a `falloff` row.
