---
# stimming-iyp7
title: 'Gas giant dive: supra S planet approach and staged atmospheric bakes'
status: completed
type: feature
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-20T21:35:40Z
updated_at: 2026-12-20T22:01:59Z
---

Tom: proceed on a branch, 15 MB for this supra S toy. Hard science above, more suggestive at depth, precomputed dioramas.

- [x] Establish branch and budget
- [x] Bake and frame a full planet with a hold nudge
- [x] Join approach to orbit and entry on both renderers
- [x] Stage atmospheric bakes for free descent and direct jumps
- [x] Check performance, layouts, build and size

- [x] Board the probe (stimming-98v0)

The weather atlas and approach work on both backends. GPU cards ready by 54 km from 65 km held. GL cards ready at 118 km heading for -20. GL opening 2 ms at 1280 x 780. Checked narrow and wide frames. Toy folder 1.2 MiB. Build, toy types and Depth tests pass.

## Summary of Changes

The new opening tracks a fixed probe from the full planet into the 260 km storm view. The camera joins the raymarch outside the hull. Distant funnels bake in advance. Checked the compiled WGSL and GL fallback. The toy occupies 1.2 MiB against its 15 MB allowance. Local branch only.
