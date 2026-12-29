---
# stimming-mro1
title: 'Star Chart: a hot star''s tap throws a burst of wind clumps'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-06T22:40:23Z
updated_at: 2026-12-14T20:11:54Z
parent: stimming-e35i
---


Star weather item 4, fourth star type (Tom, 2026-12-06). Hot stars' line-driven winds are clumpy; Wolf-Rayet winds show moving knots.

Fix: stars with `clumps` (WR 124 1.4, WR 140 1.2, Eta Carinae 1, Rigel 0.8, Zeta Ophiuchi 0.6) answer a tap with a burst of 24 knots: they leave over 1.5 s inside a 0.55 rad cone round the site, speed up to a steady speed as on the beta law, streak along their paths, grow and fade as the square of distance, gone by 10.5 s. Two bursts at most; the direction keeps the camera frame. Drawn in FINAL (`clumps()`); launched in main.js. Calm dims it to 0.6.

- [x] clumps in sun.js, main.js and FINAL
- [x] Doc line
- [x] Tom judges it live on WR 124 (Tom, 2026-12-06: yes, commit it)
- [x] Commit

## Summary of Changes

Five hot stars carry `clumps`. A tap pushes a burst (camera-frame direction, age, weight, seed) to `uClump`; FINAL's `clumps()` draws 24 streaked knots on the beta law, gone by 10.5 s.
