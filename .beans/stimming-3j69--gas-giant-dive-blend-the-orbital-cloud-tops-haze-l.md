---
# stimming-3j69
title: 'Gas giant dive: blend the orbital cloud tops, haze lid and ammonia interior'
status: completed
type: task
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-20T21:26:48Z
updated_at: 2026-12-20T21:30:50Z
---

Tom: better blending and definition through orbit and entry, like Albedo.

- [x] Compare the deck and window through entry
- [x] Blend the crests, lid and ammonia volume
- [x] Check both renderers, framing and cost

## Summary of Changes

First upper cloud pass. Round crowns and distance-filtered detail, blended haze, shared pocket density for light and view rays, lighter mist and rime. Built and regenerated WGSL. Toy types, syntax and Depth tests pass. Checked WebGPU and WebGL2, desktop and narrow views. At 31 km the bank edges hold up. At 11 km the deck still reads flat. Times varied widely on desktop, including a 68 ms moving sample at 34 km. No frame budget sign-off.

NEXT: discuss the whole descent against the deep-dive SVG. Revisit the ammonia interior and moving cost before sign-off.
