---
# stimming-4did
title: 'Star Chart: a tap throws a real CME into space'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-06T22:07:32Z
updated_at: 2026-12-14T20:06:58Z
parent: stimming-e35i
---


Star weather item 2 (Tom, 2026-12-06: "dont we have more extreme and accurate star weather"). A tap's rope faded by 260 Mm, under half the Sun's radius.

Fix: every tap flare launches a coronal mass ejection, after the ice-cream cone model: a shell on a 0.5 rad cone from the star's centre, in three parts (bright frayed front, dark cavity, bright knotted core) with a faint shock sheath. It leaves fast, coasts out past 10 radii and fades by 26 s. Seen side-on it is a bulb open below; face-on it is a halo ring round the disk. Up to four fly at once. Drawn in FINAL (`cme()` in render.js); launched and stepped in main.js. Calm slows it and dims it to 0.6.

- [x] Launch, step and uniforms in main.js
- [x] `cme()` in FINAL
- [x] Doc line
- [x] Cheap wrapped 2D noise; the core's knots only near the core (Tom: it tanked performance)
- [x] Tom judges it live (Tom, 2026-12-06: yes, commit it)
- [x] Commit

## Summary of Changes

A tap flare launches a CME drawn in FINAL (`cme()`, `vnw()` in render.js), launched and stepped in main.js. Three parts, a shock sheath, open below side-on, a halo ring face-on.
