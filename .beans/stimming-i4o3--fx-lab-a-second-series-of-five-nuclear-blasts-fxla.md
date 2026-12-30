---
# stimming-i4o3
title: 'FX lab: a second series of five nuclear blasts (fxlab/nukes)'
status: completed
type: task
tags:
    - toy:volcano
created_at: 2026-12-24T20:35:27Z
updated_at: 2026-12-24T20:35:27Z
---

Tom, 2026-12-24: 'spin off a fable subsession to do the same -- a fable series of 5 nukes -- incl at least one hyper realistic'. A second, independent series next to the Explosion card (stimming-09mp). Own files only, in fxlab/nukes/. No edit in shared/, fxlab/explosionbench.js, fxlab/cards.js or volcano/.

- [x] Page shell: pick, replay, pause, speed, camera drag
- [x] Gas on a round grid, its march and its light
- [x] Blast 1, the hyper-realistic one
- [x] Blast 2
- [x] Blast 3
- [x] Blast 4
- [x] Blast 5
- [x] Frame rate measured, console clean, reduced motion, hidden tab
- [x] Tests pass

## Summary of Changes

The page `fxlab/nukes/` plays five blasts. Keys: arrows or 1 to 5 pick, Space pauses, R replays. Drag turns the camera.

1. Desert tower at dawn, old colour film. This is the hyper-realistic one.
2. Megaton over the open sea, from an aircraft.
3. Night burst over the sea, from the shore.
4. Buried desert shot, black-and-white film.
5. Burst above the air at dusk, from a lagoon.

Blasts 1 to 4 run a round gas grid (`gas.js`), a march (`cloud.js`) and a camera with an iris (`engine.js`). Blast 5 has no gas: its light is one shader.
`tests/nukes.test.mjs` tests `physics.js`: 8 tests pass.

Measured on 2026-12-24 in the in-app pane, about 1200 by 1250 pixels:
- Live: 60 fps on blasts 1, 2, 4 and 5, at the top detail step.
- Forced timing per frame: sea 7.3 ms draw and 2.4 ms gas; night 6.2 ms and 2.4 ms; buried 19 ms at its worst, on 24 fps film.
- Pause stops the clock. The page loop returns when the document is hidden.

Not checked: reduced motion in a live browser (the code path dims the flash and closes the iris at once), and the detail step-down under load.
No file outside `fxlab/nukes/`, `tests/nukes.test.mjs` and this bean changed.
