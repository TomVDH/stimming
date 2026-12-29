---
# stimming-ozmw
title: 'Star Chart: pair 9, Luhman 16B; Procyon B'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-07T06:26:09Z
updated_at: 2026-12-14T20:07:37Z
parent: stimming-e35i
---


Pair 9 of the two-by-two fix order in stimming-4vft (Tom, 2026-12-06: 'Yes, pair 9').

Fix #14: Luhman 16's card and article say a pair of brown dwarfs; the scene draws one body. Show Luhman 16B as a second body when pulled back.
Fix #37: Procyon's article says two stars; the scene draws only Procyon A. Add Procyon B as a faint point when pulled back.

- [x] Luhman 16B: a second body when pulled back
- [x] Procyon B: a faint point when pulled back
- [x] Tom judges both live
- [x] Commit through tools/commit.sh

## Summary of Changes

- Two far companions in `COMPANIONS` (main.js), drawn as points at true distance, as for Polaris.
- Luhman 16B: 3.5 AU out (7,500 R), light 3, ramp 5, so it reads as A's twin.
- Procyon B: 15 AU out (1,570 R), light 0.4, ramp 2.6: a faint white point.
- Tom, 2026-12-06: 'Good, commit pair 9'.
