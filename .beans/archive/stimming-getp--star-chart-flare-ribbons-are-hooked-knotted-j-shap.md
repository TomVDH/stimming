---
# stimming-getp
title: 'Star Chart: flare ribbons are hooked knotted J shapes, not parallel lines'
status: completed
type: bug
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-06T22:18:57Z
updated_at: 2026-12-14T20:06:08Z
parent: stimming-e35i
---


Star weather item 1 (Tom, 2026-12-06: "there are still parallel lines on the surface"). Each ribbon was two straight strips along the whole flare, so a tap drew four even parallel lines.

Fix in `flareStrands()` (sun.js): each ribbon is a J of short pieces that runs along the neutral line and hooks in round the rope's foot; the two hooks curl at opposite ends, as in real two-ribbon flares. Each ribbon wanders at its own rate, starts at its own point and parts by its own amount; the pieces vary in width and brightness, so bright knots and dim stretches alternate. The ragged edge keeps no hook.

- [x] J ribbons of knotted pieces
- [x] Doc line
- [x] Tom judges it live (Tom, 2026-12-06: kind of, good enough)
- [x] Commit

## Summary of Changes

`flareStrands()` draws each ribbon as a J of short knotted pieces that wanders and hooks round the rope's foot; the two hooks curl at opposite ends.
