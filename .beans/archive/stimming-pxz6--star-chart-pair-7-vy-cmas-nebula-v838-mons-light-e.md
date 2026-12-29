---
# stimming-pxz6
title: 'Star Chart: pair 7, VY CMa''s nebula; V838 Mon''s light echo'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-07T06:02:31Z
updated_at: 2026-12-14T20:12:10Z
parent: stimming-e35i
---


Pair 7 of the two-by-two fix order in stimming-4vft (Tom, 2026-12-06: 'Yes, pair 7').

Fix #10: VY CMa shows no sign of its Hubble nebula (arcs, knots, clumps) at the full view or pulled back; it looks like Stephenson 2-18. Add the arc-and-knot nebula, seen pulled back.
Fix #18: V838 Monocerotis reads as a brown smudge with a red dot; Hubble's echo is a bright ring with swirls. Brighten the echo's leading rim.

- [x] VY CMa: arc-and-knot nebula pulled back
- [x] V838 Mon: a bright echo rim with swirls
- [x] Tom judges both live
- [x] Commit through tools/commit.sh

## Summary of Changes

- VY CMa: a new feature uniform `uNebArc` (star key `nebArc`) draws five wobbling dust arcs, fbm knots and a soft reflection fill, heaviest to the south-west, from about 1.5 R out, in the camera frame.
- V838 Mon: the echo gains a thin silver-blue leading rim (age 0.04, width 0.05, weight 5); the interior drops to 0.5; the fall-off eases from 1/(0.1 + r²) to 1/(0.3 + 0.7 r²).
- Tom, 2026-12-06: 'Good, commit pair 7'.
