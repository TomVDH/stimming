---
# stimming-nkc8
title: 'FX lab: Jet exhaust card on shared/jet.js'
status: in-progress
type: task
priority: normal
tags:
    - strand:fx
    - lane:claude
    - cheap:ui
    - toy:jethover
created_at: 2026-12-08T08:12:58Z
updated_at: 2026-12-14T20:13:53Z
parent: stimming-4axw
---


After Jet hover's exhaust bench (jethover/bench.js: one jet over a lined board). Knobs from the bench's rows. Tom looks.


## 2026-12-08

Tom: "yes" (build the card).

- [x] fxlab/jetbench.js: Jet hover's bench, stage 5, on shared/jet.js; board and floor twice the size, so a square view stays covered
- [x] Card: Motion pick; Jet, Shape, Flame, Heat haze, Soot knobs with units and tips; Backdrop, Grid, Soot rows; drag moves the jet
- [x] Show heat left out: it paints nothing in Jet hover's bench either
- [ ] Tom looks (2026-12-09: now Jet hover's own scene)


## 2026-12-08, the jet's chosen values

Tom: "bring in the chosen values of the jet into the fx lab -- close out after".

- [x] Knobs are Jet hover's Dev rows for the exhaust, with its ids, ranges and Tom's values for the jet (TUNE0, 2026-12-06); Throttle 45%, the hover
- [x] The toy's recipe: exhaust gas setup, applyTune, the frame's drive, heat and diamonds, the post chain (no grade)
- [x] Show heat back: it reads the heat sum (green) as the toy does; the bench read the shimmer sum
- [x] Left out: sky, sun, pad gas, first plume, grade, Look rows
- Note for Jet hover's chat: docs/toys/jethover.md, Soot, still lists the jet's defaults before e3ba7b18 (Length 7.5 m, Nozzle radius 0.66, Spread 0.15); the code has 3 m, 0.53, 0.
- [ ] Tom looks (2026-12-09: now Jet hover's own scene)

## 2026-12-09, Jet hover's scene

Tom: "the scene from jet hover to be the one for jet exhaust". fxlab/jetbench.js builds `jethover/scene.js` `buildScene('jet')` at dusk; the card keeps the toy's exhaust and its chosen values; the board, floor and Backdrop row are gone; the craft's two nozzles feed the gas; drag moves the craft. Other cards' fxHash unchanged.

- [x] Scene, camera, nozzles, depth, drag
- [ ] Tom looks
