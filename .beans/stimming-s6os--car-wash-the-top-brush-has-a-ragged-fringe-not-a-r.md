---
# stimming-s6os
title: 'Car wash: the top brush has a ragged fringe, not a ruler-straight lower edge'
status: completed
type: bug
priority: normal
tags:
    - visible
    - toy:carwash
created_at: 2026-12-24T20:18:28Z
updated_at: 2026-12-24T20:19:13Z
parent: stimming-pgku
---

Tom, 2026-12-24: keep, next effect.

**Saw:** While the top brush passed, a hard straight line crossed the glass: the drum's lower edge.

**Cause:** `topBrush()` in `carwash/src/scene/stations.ts` sampled five shells, at 1.0, 0.81, 0.62 of the radius and so on. The cloth tips end between 0.8 and 1.0, so the outer shell was always empty and the second always full. The fringe never drew.

**Change:** Eight shells: five through the fringe (1.0 to 0.8), then 0.61, 0.42 and the core. The drum's edge is now each strip's own tip.

Note: `PASS_M` is the pass that was near the FXC limits (see the pass comments). It compiles on this Mac; D3D is not checked.

- [x] Tom picks it
- [x] The change, alone
- [x] A look in motion; Tom's verdict: keep (2026-12-24)
- [x] Toy doc: no line changes

## Summary of Changes

Eight shells in `topBrush()`, five through the fringe. Tom kept it on 2026-12-24.
