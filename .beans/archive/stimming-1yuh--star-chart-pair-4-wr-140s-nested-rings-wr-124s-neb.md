---
# stimming-1yuh
title: 'Star Chart: pair 4, WR 140''s nested rings; WR 124''s nebula'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-07T05:30:15Z
updated_at: 2026-12-14T20:08:35Z
parent: stimming-e35i
---


Pair 4 of the two-by-two fix order in stimming-4vft (Tom, 2026-12-06: 'Yes, pair 4').

Fix #7: WR 140's dust shells form two opposite fans, a bow tie. JWST (2022) and the article show nearly full nested rings, one inside the next, brighter on one side.
Fix #11: WR 124's nebula M1-67 is almost invisible at the full view and at x2.7. Lift it so it frames the star.

- [x] WR 140: nested rings, brighter on one side
- [x] WR 124: the nebula frames the star at the full view
- [x] Tom judges both live
- [x] Commit through tools/commit.sh

## Summary of Changes

- WR 140 (`render.js` uShell): one superellipse frame and a smooth side weight, 0.3 to 1, replace the two fans; the shells read as nested rings, brighter up and right.
- WR 124 (`sun.js` wind.w): the nebula radius goes from 9 R to 5 R, so the knots frame the star one step out.
- Tom, 2026-12-06: 'Good, commit pair 4'.
