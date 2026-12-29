---
# stimming-z2i0
title: 'Hurricane eye: overhaul of the clouds, the eye and the march'
status: scrapped
type: task
priority: normal
tags:
    - toy:hurricane
created_at: 2026-12-24T09:08:36Z
updated_at: 2026-12-24T10:24:05Z
---

Tom, 2026-12-24: "First a serious overhaul of the clouds and the eye and the march -- then the cockpit". One visual change per commit; Tom judges each live. Files: hurricane/scene.js, hurricane/track.js, docs/toys/hurricane.md.

- [x] Light follows the real wall face: no grey, grainy bays
- [x] Wall form: uneven terraces and towers in place of even tiers
- [x] March: finer steps at the wall, far out (frame time not measured: the pane was hidden)
- [x] March: the mesh of fine lines on the far wall (the ray finds the surface before it lights it)
- [x] March: frame cost cut. bench at 1982 x 1820, before and after: wall run 9.1 to 3.7 ms, eye 10.9 to 8.2, side window 11.9 to 8.7. Tom judges it in motion.
- [ ] March: frame cost, the first reading. bench(30) at 2016 x 1504 on the Mac, shared GPU, rough: 5.6 ms before the overhaul, 7.7 ms with shade, 9 to 11 ms with the surface search
- [ ] March: the flat finish when steps run out; the blur
- [x] Relief: shade in the creases, long shadows of the towers
- [ ] The eye: cloud floor and wall rim
- [ ] The cockpit (after the clouds)

- [x] Soft cloud edges, after Gas giant dive (Tom, 2026-12-24: "Soften the edges"): wide thin ramps, a step-back entry in place of the surface search. Cost at 2016 x 1504, rough: eye 7.5 to 12.8 ms, wall run 3.4 to 10.9, side 8 to 14.7. Tom judges it in motion.

- [x] Soft edges, cost cut: one sun tap fewer, steps that grow with cover, thin samples share a light, five entry steps. bench at 2016 x 1504, rough: eye 12.8 to 10.6 ms, wall run 10.9 to 7.1, side 14.7 to 10.0.

## Reasons for Scrapping

Tom, 2026-12-24: "cancel this toy", then "Archive it". Hurricane eye is archived in toys.json.
Done before the stop: light at the real wall face, uneven terraces and a ragged rim, crease shade, the step-line fix, the frame cost cuts, soft cloud edges.
Not done: the flat finish when steps run out, the blur, the eye's cloud floor and wall rim, the cockpit.
