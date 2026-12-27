---
# stimming-8adv
title: 'Clouds: rolling storm base for Tornado alley'
status: in-progress
type: task
priority: normal
created_at: 2026-12-27T01:03:39Z
updated_at: 2026-12-27T01:29:46Z
parent: stimming-sluc
---

Tom approved a shared storm model, both backends and the Clouds card, first in Tornado alley. Related: stimming-tmuk step 3. Gas giant dive is the reference.

- [x] Give the cloud base broad folds, a turning wall and light on its edges.
- [x] Wire the Clouds card, code and Dev rows.
- [x] Compare the shot, timing and both backends.
- [ ] Tom checks the sky in motion.

WebGPU and WebGL2 draw the Storm base on Albedo. Tornado uses raw WebGL2. Checked the build-up, an F3 and three F4.5s, Tube and Shells, Dev ranges, 1280 x 800, 375 x 812 and 812 x 375. No GL errors. The profile holds the funnel joint while its shoulder turns.

M3 Pro, glass off, three F4.5s, 1469 x 1021 with the storm at 514 x 357. Alternating blocks of eight with one-pixel sync. Old / new median: 21.1 / 21.9 ms for the storm (96 each), 26.8 / 27.5 ms for the frame (72 each). Live at 1478 x 1038: 326 frames in 16.02 s, up to 965 ms between callbacks. Sustained 30 fps remains open in stimming-wudc.

Build, Tornado type check and 170 focused tests pass. Suite: only the unrelated Dépanneur query flags are stale. Site check: same two project failures as before.

NEXT: Tom checks the sky in motion before merge. Then return to frame pacing.
