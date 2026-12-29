---
# stimming-ys5s
title: 'Night viaduct: repair Pass ridges, train controls and scene switching'
status: completed
type: task
priority: normal
tags:
    - toy:viaduct
created_at: 2026-12-22T07:18:54Z
updated_at: 2026-12-22T07:36:15Z
---

- [x] Check Port and Pass in the pane against the handoff.
- [x] Repair the missing mountain faces and spikes on Pass. Checked at 1280 x 800, 375 x 812 and 812 x 375 in the pane.
- [x] Fix train interaction and scene lifecycle faults.
- [x] Check both scenes, build and type check.

## Summary of Changes

Joined the broken peak faces into three ridges. Both scenes share the single-track schedule. A press queues or cancels the return during a crossing. A stopped train starts on the first press. Help lists the ride and searchlight. Scene switches cancel stale loads, and WebGL restoration rebuilds the active scene. Slow frames reduce the pixel budget on the last two steps.

Build, Viaduct strict check and three crossing tests pass. The site check passes 114 of 115 projects. Only the root project fails on shared JS types. Pane checks: three sizes, scene keys, queue and cancel, reduced motion, idle, rapid switch and forced context recovery. Port frame intervals varied with load: 17 to 76 fps in short samples at 822 x 729 after fallback.

NEXT: Tom to judge the Pass silhouette and the single-track return in the pane.
