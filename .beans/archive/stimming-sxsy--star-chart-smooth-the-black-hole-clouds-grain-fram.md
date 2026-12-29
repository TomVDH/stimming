---
# stimming-sxsy
title: 'Star Chart: smooth the black hole clouds'' grain (frame blend)'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-06T18:33:52Z
updated_at: 2026-12-14T20:10:09Z
parent: stimming-e35i
---


Tom, 2026-12-06: refine the filtering, blending and denoising of the black hole volumetrics. He picked V1.

The cloud march uses a still per-pixel offset, so its slices show as a fixed fine grain. Blend the hole's sky pass with past frames while the view rests, as the haze does, and step the offset each frame so the grain averages out.

- [x] Hole pass into its own target; blend with a history at rest
- [x] March offset steps each frame while the blend is on
- [x] Dev row: Cloud smoothing
- [x] Doc lines
- [x] Show, Tom looks

Finding (2026-12-06): with film grain off, the frame's fine detail drops from about 10 to 2.4; most visible grain is the Post Grain, not the march.

## Summary of Changes

- At rest, the hole's sky pass draws into its own target and blends with a two-frame history; moving, the weight drops at once.
- The cloud march offset steps by the golden ratio each frame while the blend is on, so its grain averages out.
- Dev row Black hole > Cloud smoothing (0 is off). None under reduced motion.
- Tom, 2026-12-06: looking fantastic.
