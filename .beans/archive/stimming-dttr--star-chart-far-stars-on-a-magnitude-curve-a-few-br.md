---
# stimming-dttr
title: 'Star Chart: far stars on a magnitude curve, a few bright over many faint'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-06T21:53:42Z
updated_at: 2026-12-14T20:12:23Z
parent: stimming-e35i
---


Ranked item 1 of stimming-sl8z. Far out the sky read empty: the stars sat under the grain, all about the same faint grey.

Fix in `starfield()` (FINAL, starchart/render.js): fewer stars; brightness from a magnitude 0 to 5, a factor of 100, most near the faint end, with a floor over the grain; a bright star wears a small soft halo.

- [x] Magnitude curve and halo
- [x] Doc line
- [x] Tom judges it live far out (Tom, 2026-12-06: yes, a little dimmer, clear only at max zoom out)
- [x] Dim to 0.8; show as the cube of the pull-back
- [x] Commit

## Summary of Changes

`starfield()` runs on a magnitude curve with a halo on bright stars. FINAL dims it to 0.8 and weighs it by the cube of the pull-back, so the stars show clearly only far out.
