---
# stimming-w2rd
title: 'Car wash: the blower''s air carries the beads up the glass, not down'
status: in-progress
type: bug
created_at: 2026-12-25T06:09:50Z
updated_at: 2026-12-25T06:09:50Z
parent: stimming-pgku
---

The second half of stimming-9un5. The pane added the air's drift to the bead field's sample point, so the beads slid down the glass under the blower. The runs already turn up the glass (`motion.m`).

- [x] Pane: the drift is subtracted, so the beads go up the rake (`carwash/src/post/pane.ts`)
- [x] A real run at 60 fps: beads and runs draw under the air, no console errors; tsc clean
- [ ] Tom's look in motion: stills 0.7 s apart cannot show the direction

The direction is checked from the code: glass y points up the rake (the air line's ridge is at y above the line).
