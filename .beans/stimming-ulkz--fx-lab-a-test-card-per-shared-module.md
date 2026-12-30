---
# stimming-ulkz
title: 'FX lab: a test card per shared module'
status: in-progress
type: task
priority: normal
tags:
    - toy:beer
created_at: 2026-12-05T20:15:00Z
updated_at: 2026-12-19T11:46:25Z
parent: stimming-cqs5
---


Every shared module gets a card in fxlab/ to test it alone.

- [x] List the modules in shared/ and the cards fxlab/ has
- [x] Plan the missing cards for Tom
- [ ] Build them one at a time: Water done 2026-12-09 (fxlab/waterbench.js); next Wet glass, Bokeh, Environment, Sky and time, Rocket, noise swatches

## Inventory (2026-12-05)

FX lab has three places a module shows. Bench: its own tab (Tune, Toys, Copies). Together: a card in All together. Neither: no test bed.

| Module | Toys | In FX lab | Proposed card |
|---|---|---|---|
| glow.js | 47 | bench, together | has one |
| grade.js | 33 | bench, together | has one |
| output.js | 31 | bench, together | has one |
| flare.js | 14 | bench, together | has one |
| flashguard.js, flashguard-three.js | 21, 41 | bench (Flash guard) | has one |
| daytime.js | 7 | bench | has one |
| clouds.js | 5 | bench | has one |
| smoke.js | 10 | bench | has one |
| precip.js | 7 | bench, together | has one |
| sky.js | 11 | together, All checks | bench tab (motion) |
| water.js | 9 | bench (2026-12-09), together | has one |
| wetglass.js | 9 | together | bench tab (motion) |
| fire.js | 15 | none | bench tab (motion) |
| glassrain.js | 14 | none | bench tab (motion) |
| bokeh.js | 11 | none | bench tab (still) |
| environment.js | 6 | none | bench tab (still) |
| weather.js | 6 | none | bench tab (motion) |
| air.js, atmosphere.js, sunmoon.js | 4, 1, 1 | none | one Sky and time tab (still, date and place knobs) |
| precipfield.js | 3 | none | bench tab (motion) |
| rocket.js | 3 | none | bench tab (motion) |
| tarp.js | 1 | none | bench tab (motion); gv9j says "not asked" |
| noise.js | 0 | none | bench tab (still, one swatch per noise) |
| pointer.js | 0 | none | pointer pad (drag, hold readout) |
| voices.js | 0 | none | sound pad (muted until pressed) |

Infrastructure, no card: detail.js, devrows.js, gl.js (the Plain tab covers it), glsl-prune.js, glyphs.js, motion.js.
Toy counts are a grep of toy files for the import; fxlab/data.json from tools/stackaudit.mjs is the exact count.

## Fire card (2026-12-06)

Tom, 2026-12-06: "the fx lab should be able to field everything in our stack".

- [x] Fire: a WebGPU card in the same page (fxlab/firebench.js); three 0.186.1 maps in an importmap scope beside the bench's 0.170.
- [x] 18 knobs: fire.u scalars at module defaults, and setSteps().
- [x] tools/stackaudit.mjs lists fire.js; fxlab/data.json gains only the fire.js record (a full --write rewrites 34k lines of docs/inventory-stack.json).
- [ ] Toys tab shows 1 toy: the audit misses toys that load fire.js from sub-files (beer/src, tablecloth, jethover, starchart).
- [x] Tom's look at the card (2026-12-06: "Looks right").

## Glass rain card (2026-12-06)

Tom, 2026-12-06: "Glass rain next".

- [x] A bench card: the Daytime test scene seen through grBeads, grRuns and grFog, then the shared post chain. The fog blur is a lab blur, not bokeh.js.
- [x] 9 knobs: wet, bead density, wind, run angle, run speed, fog, fog patches; pane size and hour are lab only.
- [x] Play shares Precip's clock; the loop stops on another module.
- [x] fxlab/data.json gains the glassrain.js record: 11 toys.
- [ ] Tom's look at the card.

## Glass rain card matches the toys (2026-12-06)

Tom: "it is not matching the fog of train ride ... the purpose of this shared module is to give the fidelity we already have in toys"; "Both, card first".

- [x] A Toy switch: Train Ride runs its own lines (runFlow() speed feed, bokeh.js at its sizes, tint, contact, veil, rim); Window seat runs its own call (RS 0.818, strip 0.15, no fog).
- [x] Train speed is one knob, as in the toy; the old free knobs are gone.
- [ ] Tom's look at the card.
- Next: stimming-fz7i moves the glue into the module.

## Water card (2026-12-09)

Water has its own bench card: `fxlab/waterbench.js`, shared/water.js on its own WebGL2 canvas under shared/sky.js, with Swell, Chop, Wave sets, Rain rings and Hour. Play runs the water only while the card is open; reduced motion starts paused. No `shared/` change.

Tom, 2026-12-19: the FX lab strand resumes as docs/plans/fx-front.md, bean stimming-fyw3. New cards: Sky, 2D fluid, Cloud deck as a Clouds model. Tom did not pick oil fire or 2D smoke.
