---
# stimming-e3aw
title: 'Explosion, desert: the top goes on billowing upward'
status: completed
type: task
priority: normal
created_at: 2026-12-25T19:07:53Z
updated_at: 2026-12-26T07:49:56Z
parent: stimming-sluc
---

Tom, 2026-12-25, on the third gap of stimming-pdg1: 'Yes, desert next'. Tom praised this look on 2026-12-24 ('really strong') with one wish: 'we want the top of the clouds to cintinue billowing up'.

The top reaches 3.7 km at 17 s, then nearly stops; it ends at 4.5 km. A 7 kt test ended near 8 km. Only the late climb changes. The flash, the fireball, the stem, the dust and the first 20 s stay.

- [x] Before pictures and sizes
- [x] The top goes on climbing to the end of the shot
- [x] The first 20 s and the stem hold
- [x] Measure and look again, WebGPU and WebGL2
- [x] Type check and tests
- [x] Tom looks (2026-12-26: 'Yes, ocean next')

## Result

Real metres and seconds, 70 % yield, WebGPU. One cell is 56 m.

| | Before | After |
|---|---|---|
| Top at 8 s | 2130 | 2130 |
| Top at 17 s | 3700 | 3750 |
| Top at 25 s | 4140 | 4260 |
| Top at 50 s | 4370 | 4590 |
| Top at 90 s | 4420 | 4760 |
| Top at 125 s | 4480 | 5100 |
| Cap radius at 125 s | 1740 | 1820 |

- Two of the desert's own knob values in `shared/explosion-fx.ts` change: Stabilisation strength 0.3 to 0.25, Latent heat 0.5 to 0.65. The camera stays.
- The card's frame ends at 5240 m and its box of air at 6160 m, so 8 km (a 7 kt test) does not fit. The first climb is still faster than a real one.
- Seen as stills on the card. WebGPU at the final values; WebGL2 at Latent heat 0.75. Live motion is not judged.

## Summary of Changes

The desert's cap goes on climbing to the end of the shot: Stabilisation strength 0.25 and Latent heat 0.65 (commit c78a950e1).
