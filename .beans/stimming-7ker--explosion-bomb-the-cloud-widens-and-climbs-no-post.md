---
# stimming-7ker
title: 'Explosion, bomb: the cloud widens and climbs, no post'
status: completed
type: task
priority: normal
created_at: 2026-12-25T18:48:36Z
updated_at: 2026-12-25T18:56:04Z
parent: stimming-sluc
---

Tom, 2026-12-25, on the second gap of stimming-pdg1: 'Yes, bomb next'.

The bomb's cloud is a post: 14 m in radius at every height, it stops at 60 m and sinks after 13 s. Church (table II) gives 147 to 196 m at 30 s for 560 lb, and it still climbs. Bomb only; the flash, the fan of dirt and the fireball stay.

- [x] Before pictures and sizes
- [x] The cloud climbs and widens
- [x] The camera holds it in the frame
- [x] Measure and look again
- [x] Type check and tests
- [x] Tom looks: 'Yes', 2026-12-25

## Result

Real metres and seconds, 70 % yield. One cell is 2.3 m.

| | Before | After | Paper |
|---|---|---|---|
| Top at 6 s | 51 to 55 | 95 | none |
| Top at 13 s | 53 to 60 | 127 | none |
| Top at 22 s | 51 to 57 | 132 | Church: 147 to 196 at 30 s, 560 lb |
| Widest, 22 s | 17 | 38 | none |
| Fireball radius | 14 to 15 | 14 to 15 | sets the charge |

- Only the bomb's own knob values in `shared/explosion-fx.ts` change: slower cooling, more lift and growth, a higher and softer ceiling, less fallout. The flame threshold goes up, so the fire dies at nearly the same time (3 s, before 2.5 s).
- The card's camera stands further back for the bomb (zoom 2.3 to 1.25), so the cloud fits. The first flash and the fan look smaller in the frame.
- The cloud is still thick when the shot starts again. At full yield its top is 141 m, just over the frame.
- Seen as stills on the card, WebGL2 only: this kind has no WebGPU version. Live motion is not judged.

## Summary of Changes

The bomb's cloud climbs to 132 m and widens into a head on a stem; the card's camera stands back for it (a5943b571).
