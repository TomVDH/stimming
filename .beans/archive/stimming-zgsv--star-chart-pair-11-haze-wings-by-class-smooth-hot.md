---
# stimming-zgsv
title: 'Star Chart: pair 11, haze wings by class; smooth hot-star faces'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-07T06:45:36Z
updated_at: 2026-12-14T20:10:45Z
parent: stimming-e35i
---


Pair 11 of the two-by-two fix order in stimming-4vft (Tom, 2026-12-06: 'Yes, pair 11').

Fix #20: the same horizontal bow-tie haze wings sit on every star at the full view, dwarfs and white dwarfs too, so bodies look alike. Tie the wings to class; none on dwarfs and dead stars.
Fix #21: large white cloud blotches on O, B and A stars (Zeta Oph, Rigel, Sirius, S5-HVS1); Sirius shows dark spots. Smooth faces; no dark spots on A stars.

- [x] Wings tied to class
- [x] Smooth hot-star faces, no dark spots
- [x] Tom judges both live
- [x] Commit through tools/commit.sh

## Summary of Changes

- The wings are the full-view streamer corona. A new `crown` key in sun.js (default 1) scales it; 0 on the neutron stars, the brown dwarfs, and the O, B, A and Wolf-Rayet stars (19 bodies). The white dwarfs had none already.
- Zeta Oph, Rigel, Sirius, S5-HVS1 and Fomalhaut: the surface texture `disk[1]` drops to 0.1 and the dark filaments `disk2[1]` to 0.
- Not done: the finding's faint streaks.
- Tom, 2026-12-06: 'Good, commit pair 11'.
