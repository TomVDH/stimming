---
# stimming-8611
title: 'Deep vent: looks pass'
status: in-progress
type: task
priority: normal
created_at: 2026-12-07T02:59:57Z
updated_at: 2026-12-07T03:27:33Z
---

Tom, 2026-12-06: Deep vent has potential; looks pass first. One visual change at a time; Tom judges each live before the next.

- [x] 1. The plume shadows the rock: tried, no visible gain, taken back
- [x] 2. Mineral materials: anhydrite crust, sulfide sheen, rust streaks, mats
- [x] 3. Depth haze: the rock shadows the water's glow (light shafts)
- [ ] Q1 to Q10 again; toy doc Measured row

## Notes

- Change 1, 2026-12-06: smoke optical depth along the light ray (8 samples in the plume box). Old and new stills at four lure spots differ in fewer than 100 of 4 million pixels. The lure plane (z = -1.4) is in front of the plume, and the plume rises above the rock. The smoke almost never stands between the lure and the stone. The code was taken back. The smoke shadow can show in the water's glow instead (change 3).

- Change 3, 2026-12-06: the water's glow ignored the rock. It shone through the vent and wrapped round it, so with the lure left of the vent it read as behind the vent (Tom: 'from the right of the vent to the left ... it goes behind'). Now 8 equiangular samples per pixel test the light against a smooth chimney shape and the mean plume density. Probe at 1280 x 800, Tom's Mac: about 9.5 ms a frame against 4.4 ms before.

- Change 2, 2026-12-06: anhydrite crust in patches round the mouth, orange in thick rust, paler mats, a dull brass sheen on bare sulfide. The first crust was too bright and busy (a pale camo pattern); it is now larger, sparser, darker grey patches near the lip. No change in frame time.
