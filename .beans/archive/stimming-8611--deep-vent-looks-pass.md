---
# stimming-8611
title: 'Deep vent: looks pass'
status: completed
type: task
priority: normal
tags:
    - toy:deepvent
created_at: 2026-12-07T02:59:57Z
updated_at: 2026-12-14T20:06:00Z
---


Tom, 2026-12-06: Deep vent has potential; looks pass first. One visual change at a time; Tom judges each live before the next.

- [x] 1. The plume shadows the rock: tried, no visible gain, taken back
- [x] 2. Mineral materials: anhydrite crust, sulfide sheen, rust streaks, mats
- [x] 3. Depth haze: the rock shadows the water's glow (light shafts)
- [x] Q1 to Q10 again; toy doc Measured row

## Notes

- Change 1, 2026-12-06: smoke optical depth along the light ray (8 samples in the plume box). Old and new stills at four lure spots differ in fewer than 100 of 4 million pixels. The lure plane (z = -1.4) is in front of the plume, and the plume rises above the rock. The smoke almost never stands between the lure and the stone. The code was taken back. The smoke shadow can show in the water's glow instead (change 3).

- Change 3, 2026-12-06: the water's glow ignored the rock. It shone through the vent and wrapped round it, so with the lure left of the vent it read as behind the vent (Tom: 'from the right of the vent to the left ... it goes behind'). Now 8 equiangular samples per pixel test the light against a smooth chimney shape and the mean plume density. Probe at 1280 x 800, Tom's Mac: about 9.5 ms a frame against 4.4 ms before.

- Change 2, 2026-12-06: anhydrite crust in patches round the mouth, orange in thick rust, paler mats, a dull brass sheen on bare sulfide. The first crust was too bright and busy (a pale camo pattern); it is now larger, sparser, darker grey patches near the lip. No change in frame time.

- Q1 to Q10, 2026-12-06, in the in-app browser on a temporary copy with counters (no Playwright): all pass. Q1 node --check clean. Q2 every control, gesture and key with a clean console. Q3 stills at 1280 x 800 and 375 x 812, sent to Tom. Q4 drifting 28.8 fps, asleep 0 calls. Q5 hidden 0 calls. Q6 reduced motion: plume and snow still, flash 0.48, settles to 0 frames. Q7 2 bar controls; How to play has 6 rows (the four-row rule names the old key strip). Q8 arrows 0.3 m, F flashes, R goes home. Q9 context running after a click, suspended once asleep. Q10 draw median 9.0 ms home, 8.5 ms plume, 10.2 ms right. Shared keys restored: motion, sound and calm unset, quality high.

## Summary of Changes

The plume shadow on the rock was tried and taken back: no visible gain. Shadow shafts: rock and smoke shade the water glow, which also stops the orb reading as behind the vent (`27586b02`). Mineral materials: anhydrite crust, orange rust, paler mats, brass sheen on sulfide (`79d0fc1d`). Q1 to Q10 pass; the toy doc has the new frame time.
