---
# stimming-9dyb
title: 'Sonder: keep unused media out of WebGPU release measurements'
status: completed
type: bug
priority: normal
tags:
    - toy:sonder
created_at: 2026-12-28T01:01:30Z
updated_at: 2026-12-28T01:11:41Z
parent: stimming-msj1
---

Release checks for stimming-qp1w, plan 0.2 and 8.1.

- [x] Check the live WebGPU page, recent experiments and tests.
- [x] Reproduce the extra media work during the fixed views.
- [x] Keep TV and ambience off the fixed-view bench only.
- [x] Verify media requests, record timings and check normal play.

## Summary of Changes

The main bench no longer arms TV playback or preloads the city mix. Before: all eight loops continued decoding after the result (1454 to 1658 frames each). After: no video playback or media requests. Same calls and triangles in all five Medium views. See docs/plans/sonder-release.md for three tiers. Timing varied. No speedup claim.

Normal play: native WebGPU reached full rooms, eight videos and five sounds. In a 1280×800 frame, the clock stopped off screen and at Slow TV sleep and resumed on return and wake. At 375×812 with reduced motion the clock stayed at zero and Up moved one floor. Switching tabs left document.visibilityState visible. A real hour hidden and native device loss remain unchecked. The old context check covers GLSL only. The server reset some module connections on reload. Retried on port 8000. Root favicon 404 and existing renderer warnings remain.

Tests: 106 passed, 8 Dev TODOs, 0 failed. The Dev test reads the older main.js. Menu parse and syntax passed. Site and shaderbench/scenes type checks fail. A separate check of gpu/main.js reports 13 diagnostics outside the edits.

NEXT: High misses both budgets. Tom can compare A and B in the seed 7 tower. A full-scene comparison needs his approval. No change to the live look or controls.
