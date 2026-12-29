---
# stimming-w2rd
title: 'Car wash: the blower''s air carries the beads up the glass, not down'
status: completed
type: bug
priority: normal
tags:
    - toy:carwash
created_at: 2026-12-25T06:09:50Z
updated_at: 2026-12-25T06:14:48Z
parent: stimming-pgku
---

The second half of stimming-9un5. The pane added the air's drift to the bead field's sample point, so the beads slid down the glass under the blower. The runs already turn up the glass (`motion.m`).

- [x] Pane: the drift is subtracted, so the beads go up the rake (`carwash/src/post/pane.ts`)
- [x] A real run at 60 fps: beads and runs draw under the air, no console errors; tsc clean
- [x] Tom's look in motion: keep (2026-12-24)

The direction is checked from the code: glass y points up the rake (the air line's ridge is at y above the line).

## Summary of Changes

The pane subtracts the air's drift from the bead field's sample point, so the beads go up the rake under the blower.
