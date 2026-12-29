---
# stimming-3upr
title: 'Car wash: the foam fill is steady from run to run'
status: completed
type: bug
priority: normal
tags:
    - visible
    - toy:carwash
created_at: 2026-12-24T19:30:29Z
updated_at: 2026-12-24T19:33:09Z
parent: stimming-pgku
---

Follows `stimming-urvb`. Tom, 2026-12-24: keep, fix the holes.

**Saw:** With the wider spread, two runs at 60 fps still left about eight holes; one slower run left three. The spread moves one map cell per frame, so it cannot be relied on to close the gaps between clumps.

**Change:** In `SIM_FS` (`carwash/src/glass/shader.ts`) the smallest clump is larger: radius 0.36 to 1.16 of a cell, was 0.2 to 1.0. The clumps overlap when they land, so the fill does not depend on the spread. Check run at 60 fps: three small holes.

- [x] Tom picks it
- [x] The change, alone
- [x] A look in motion; Tom's verdict: keep (2026-12-24)
- [x] Toy doc: no line changes

## Summary of Changes

Larger smallest clump in `SIM_FS`; the fill no longer depends on the spread. Tom kept it on 2026-12-24.
