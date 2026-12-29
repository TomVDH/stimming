---
# stimming-fez6
title: 'Gas giant dive: restore the near raymarched funnels during entry to the upper void'
status: completed
type: task
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-20T21:18:58Z
updated_at: 2026-12-20T21:26:11Z
---

Tom: optimize and bring back the upper void funnels. First visual pass of orbit and entry, haze lid, ammonia deck and upper void.

- [x] Audit module standards, prior experiments and current views
- [x] Keep the near pair live through card warmup and clear their sightline
- [x] Cut wasted march and bake work on both renderers
- [x] Compare timings, check the capsule and validate builds

## Summary of Changes

The close pair marches from frame one. The capsule clears below the deck and frames a funnel in portrait. Clipped 512 by 344 distant cards with no synchronous GL readbacks take 16.1 MiB. The default keeps its far bake through warmup. A generation change cancels stale strips.

In-app browser, 1536 by 960, −20 km, far cube off, 15 synchronized frames per sample. Mixed moving/still ms: WebGPU 21.1/32.7, WebGL2 16.6/24.4. No twisters: 21.3/32.6 and 15.6/23.8. Short samples vary with load. Card setup measured 1.26 s and 2.05 s after, 8.41 s and 36.55 s plus 3.78 s GL packing before. Checked all five modes, portrait and landscape, cube swaps and restarts. Build, toy types, syntax and Depth tests pass. Site check reports shared TS errors.

NEXT: blend the lid, ammonia deck and cloud tops.
