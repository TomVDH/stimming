---
# stimming-riw2
title: 'Star Chart: bake Beta Lyrae''s gas stream tube'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-07T01:04:36Z
updated_at: 2026-12-14T20:06:07Z
parent: stimming-e35i
---


Tom, 2026-12-06: bake all the low-risk live parts. Bake 2 of 4.

The live march ran the stream tube, 11 segments, twice per sample. The tube holds still in the donor's frame, so it bakes once into a 3D texture (R16F, about 0.03 R a texel); the clump noise stays live.

- [x] GBAKE shader and 3D texture, baked when a path first shows
- [x] VOL reads the bake; live path behind the Dev row Bake, Binary stream
- [x] QA: full view, baked against live: mean 0.32 of 255, max 4
- [x] Doc line in docs/toys/starchart.md
- [x] Tom judges live

## Summary of Changes

Beta Lyrae's stream tube bakes into an R16F 3D texture in the donor's frame (GBAKE, 0.03 steps). VOL reads the bake. The texture rebakes when the path changes. The Dev row Bake, Binary stream switches back to the live tube. Baked against live: mean 0.32 of 255, max 4. Tom: 'Look right'.
