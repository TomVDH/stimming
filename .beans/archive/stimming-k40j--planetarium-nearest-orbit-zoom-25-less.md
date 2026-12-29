---
# stimming-k40j
title: 'Planetarium: nearest orbit zoom 25% less'
status: completed
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T04:22:36Z
updated_at: 2026-12-14T20:10:41Z
parent: stimming-f492
---


Tom (2026-12-06): 'max zoom in is WAY too close for the planets -- make it 25% less zoom in the max'. The plain orbit's z 0 shows the world 0.75 times as large: near x10.4, was x13.9.

- [x] orbitScale(0) = 0.75 x 2^3.8 in view/zoom.ts
- [x] Zoom test updated first, then passing
- [x] Checked in own tab: Moon at z 0, radius 2.93 frame heights
- [x] Toy doc lines

## Summary of Changes

The orbit's nearest stop now shows the world 25 % smaller: orbitScale(0) is 0.75 x 2^3.8 (near x10.4). The curve to the full view stays smooth. The boot's home stop moves with it. Crest views are unchanged.

## Follow-up (2026-12-06)

Tom: 'max zoom still WAY too zoomed'. He picked the whole disc in frame. orbitScale(0) is now 0.9 / 0.66 (near x1.36): the disc spans 0.9 of the open stage. Checked on Earth in own tab: 0.90. On the aurora Tom said it need not always show; no change.
