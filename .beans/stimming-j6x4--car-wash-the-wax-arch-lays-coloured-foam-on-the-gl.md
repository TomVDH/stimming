---
# stimming-j6x4
title: 'Car wash: the wax arch lays coloured foam on the glass'
status: completed
type: task
priority: normal
tags:
    - toy:carwash
created_at: 2026-12-24T20:54:32Z
updated_at: 2026-12-24T20:56:41Z
parent: stimming-pgku
---

Tom, 2026-12-24: "Coloured wax foam". Before, nothing on the glass read as wax.

The wax arch lays foam on the glass in three bands: pink, yellow, blue. The spot rinse washes it off.

- [x] Sim: wax foam with a dye above 1 (`carwash/src/glass/shader.ts`)
- [x] Pane: `dyeOf` gives the wax colours (`carwash/src/post/pane.ts`)
- [x] Look at 60 fps in a real run: foam lands, covers, the spot rinse clears it; no console errors; tsc clean
- [x] Tom's look: keep (2026-12-24)

The mist in lamp light stays in stimming-9avy.

## Summary of Changes

The wax arch lays foam on the glass in pink, yellow and blue bands. A dye above 1 in the sim's alpha marks wax; `dyeOf` in the pane gives its colour. The spot rinse runs heavy where the foam lies and carries it off.
