---
# stimming-u2w8
title: 'Star Chart: a red supergiant''s tap lifts a dust puff'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-06T22:32:13Z
updated_at: 2026-12-14T20:07:03Z
parent: stimming-e35i
---


Star weather item 4, second star type (Tom, 2026-12-06). Betelgeuse's Great Dimming began with a surface mass ejection: a lifted plume cooled into dust and darkened part of the star (Dupree 2022).

Fix: stars with `puff` (Betelgeuse 1, VY CMa 1.2, Stephenson 2-18 1.2, WOH G64 1) answer a tap with a dust puff. A hot plume glows at the site for about a second; then dust condenses over a ragged, mottled patch that grows to 0.5 rad over about 6 s and darkens and reddens the disk; past the limb a dust cloud rises and spreads, lit by scattered starlight. It clears by 32 s. Drawn in FINAL (`dustPuff()`); launched in main.js with the flare. Calm dims it to 0.6.

- [x] puff in sun.js, main.js and FINAL
- [x] Doc line
- [x] Tom judges it live on Betelgeuse (Tom, 2026-12-06: yes, commit it)
- [x] Commit

## Summary of Changes

Four red supergiants carry `puff`. A tap sets `uPuff` and `uPuffW`; FINAL's `dustPuff()` draws the hot plume, the ragged reddened dust patch and the cloud past the limb, clearing by 32 s.
