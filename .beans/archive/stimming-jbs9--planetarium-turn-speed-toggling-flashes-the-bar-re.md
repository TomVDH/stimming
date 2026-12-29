---
# stimming-jbs9
title: 'Planetarium: Turn speed toggling flashes: the bar re-centres under the pointer'
status: completed
type: bug
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T07:25:21Z
updated_at: 2026-12-14T20:10:03Z
parent: stimming-f492
---


Tom (relayed, 2026-12-07): 'we have flashes and weirdness when toggling the rotation speed'.

Cause: the Turn word changes width with each speed (Real time 121 px, ×5 66 px). The centred bar then moves up to 27 px. A pointer that rests on Turn lands on Info, and Info's hover flash plays.

- [x] Reproduce: button rects before and after each press
- [x] Fix: all speed words stand in one grid cell; the button keeps the widest width
- [x] Check: five presses, every button stays put

## Summary of Changes

bar.ts rateLabel() renders every speed in one .pl-rate cell; only the picked one shows. index.html styles the cell.

Not fixed here: the turn clock first shows the new speed, then drops to the eased speed and climbs (main.ts H.rate).
