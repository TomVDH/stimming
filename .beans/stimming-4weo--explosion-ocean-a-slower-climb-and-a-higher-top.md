---
# stimming-4weo
title: 'Explosion, ocean: a slower climb and a higher top'
status: in-progress
type: task
priority: normal
created_at: 2026-12-26T07:49:56Z
updated_at: 2026-12-26T08:07:40Z
parent: stimming-sluc
---

Tom, 2026-12-26: 'Yes, ocean next' (after stimming-pdg1). He praised the stem, the rings and the shrouds, and wants a deep dome, never a saucer: they stay.

The fireball fits 2.8 Mt. The top climbs about 3 times too fast, then ends too low: 12.5 km at 165 s, against 1 Mt: 6.4 km at 42 s, 9.7 at 66, 16.1 at 150, 19.3 at 228 (Glasstone table 2.12).

- [x] Before pictures and sizes
- [x] A slower climb and a higher top, as V2
- [x] The stem, the rings and the shrouds hold
- [x] Measure and look again, WebGPU and WebGL2
- [x] Type check and tests
- [ ] Tom looks (2026-12-26: 'We keep both and I asses later'. V1 and V2 both stay)

## Result

Real metres and seconds, 70 % yield, WebGPU. One cell is 146 m. V1 is read between measured moments where it says about.

| | V1 | V2 | 1 Mt test (Glasstone 2.12) |
|---|---|---|---|
| Top at 20 s | about 8100 | 5680 | |
| Top at 42 s | about 10600 | 8880 | 6400 |
| Top at 66 s | about 11600 | 11360 | 9700 |
| Top at 150 s | about 12500 | 12670 | 16100 |
| Top at the end | 12670 (165 s) | 12810 (275 s) | |

- V2: pace 0.3 (was 0.5), Stabilisation height 43 (33), Latent heat 0.65 (0.6), Cooling 0.03 (0.035), Fallout 0 (0.001).
- Fallout 0.001 at a small step loses smoke to half-float rounding on WebGPU, so the slow cloud faded away. 0 keeps it.
- The shot now runs 283 real seconds (was 170). At full yield the top ends at 13.4 km; the picture ends at 13.6 km, so 16 km does not fit.
- The stem, rings and shrouds hold; the shrouds are gone near the end, as in V1. Seen as stills on WebGPU and WebGL2; live motion is not judged.
