---
# stimming-bljh
title: 'Explosion, fertilizer: the cloud climbs, it does not stop at 580 m'
status: completed
type: task
priority: normal
created_at: 2026-12-25T18:56:05Z
updated_at: 2026-12-25T19:07:53Z
parent: stimming-sluc
---

Tom, 2026-12-25, on the third gap of stimming-pdg1: 'Yes, fertilizer next'.

The cloud reaches 0.58 km and stops 13 s after the blast. Beirut reached about 1.6 km (Goldstein). Fertilizer only. The burning shed, the lumpy orange ball, the white dome, the rust-red cloud and the shock stay.

- [x] Before pictures and sizes
- [x] The cloud climbs higher and goes on climbing
- [x] The camera holds it in the frame
- [x] Measure and look again
- [x] Type check and tests
- [x] Tom looks: 'Yes', 2026-12-25

## Result

Real metres, real seconds after the blast, 70 % yield. One cell is 11 m.

| | Before | After | Paper |
|---|---|---|---|
| Fireball radius, first 0.5 s | 82 to 106 | 95 to 106 | 140 to 145 (Aouad) |
| Top at 13 s | 570 | 605 | none |
| Top at 25 s | 582 | 784 | none |
| Top at 55 s | 582 | 806 | about 1600 at its highest (Goldstein) |
| Cap radius at 55 s | 246 | 246 | none |

- Only the fertilizer's own knob values in `shared/explosion-fx.ts` change: slower cooling, a little less lift, more growth, a higher and much softer ceiling. The flame threshold goes up a little, so the fire dies as before.
- The cap is now a deep dome, not a flat disc.
- The card's box of air is 986 m tall, so 1600 m does not fit. The climb is slow after 25 s.
- The card's camera stands further back (zoom 1.35 to 1). At full yield the top is 885 m, just over the frame.
- Seen as stills on the card, WebGL2 only: this kind has no WebGPU version. Live motion is not judged.

## Summary of Changes

The fertilizer cloud climbs to about 800 m under a domed cap; the card's camera stands back for it (d212cd844).
