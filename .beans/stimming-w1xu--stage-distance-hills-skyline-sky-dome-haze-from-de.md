---
# stimming-w1xu
title: 'Stage: distance: hills, skyline, sky dome, haze from depth'
status: in-progress
type: task
priority: high
tags:
    - lane:claude
    - score:18
    - strand:fx
created_at: 2026-12-08T05:06:22Z
updated_at: 2026-12-10T08:30:49Z
parent: stimming-rmap
blocked_by:
    - stimming-cr34
---

Procedural, no asset files. Tom looks.

- [x] Build
- [ ] Tom looks

## Build notes (2026-12-10)

stage.js gains the distance layer: a vertex-coloured sky dome (dusk gradient, warmer toward the sun's azimuth, unlit and fog-free), a 400 m far ground, fourteen low dome hills and seventeen skyline blocks as unlit silhouettes, and FogExp2 haze (0x33415c, density 0.006) returned as st.fog. spike-stage.html sets scene.fog on all three paths; the builder's other returns are unchanged.

Seeded and procedural throughout. The spike page still passes 7 of 7 checks with a clean console (mean luminance A 51.8, B 51.1, C 51.3). Hills and skyline read through the gaps between the street buildings. Awaiting Tom's look in the spike-stage.html tab.
