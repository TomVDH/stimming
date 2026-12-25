---
# stimming-i4o3
title: 'FX lab: a second series of five nuclear blasts (fxlab/nukes)'
status: in-progress
type: task
created_at: 2026-12-24T20:35:27Z
updated_at: 2026-12-24T20:35:27Z
---

Tom, 2026-12-24: 'spin off a fable subsession to do the same -- a fable series of 5 nukes -- incl at least one hyper realistic'. A second, independent series next to the Explosion card (stimming-09mp). Own files only, in fxlab/nukes/. No edit in shared/, fxlab/explosionbench.js, fxlab/cards.js or volcano/.

- [x] Page shell: pick, replay, pause, speed, camera drag
- [x] Gas on a round grid, its march and its light
- [x] Blast 1, the hyper-realistic one
- [ ] Blast 2
- [ ] Blast 3
- [ ] Blast 4
- [ ] Blast 5
- [ ] Frame rate measured, console clean, reduced motion, hidden tab
- [ ] Tests pass

## State on 2026-12-24 (work stopped at a usage limit)

- Blast 1 is done and pushed: `Desert tower at dawn, old colour film` (the hyper-realistic one).
- Blast 2 is a draft in `shots.js` (`draft: true`, so the page leaves it out): `Megaton over the open sea, from an aircraft`. The gas runs and the cap flattens under the lid. Still wrong: the cumulus layer draws as pyramids with a dither pattern, the Wilson dome is a flat white disc, the stem's lobes are too coarse, and `uGain`, `uCap` and `riseOf` are guesses, not measured.
- Blasts 3 to 5 are not started: night burst over the sea from the shore; buried desert shot in black-and-white film (the gas has the fountain source `uJet`); high-altitude burst as an aurora at dusk (no gas).
- Not done: tests for `physics.js`, frame rate in a visible pane, reduced motion and hidden-tab checks.
- Timing on an M3 Pro at a 1139 x 1316 buffer, read with a forced sync: 5.6 ms a gas step, 14.8 ms a frame of blast 1. Blast 1 draws at film's 24 frames a second, so it holds 60. A blast with no film must draw in less.
- Tools: open the page with `#dev`; `__nukes.sheet(i, [times], { cols, wide, plane })` lays stills out, `__nukes.probe('dye')` reads the gas.
