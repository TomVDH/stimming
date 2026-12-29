---
# stimming-hlx2
title: 'Star Chart: tap bursts bring a storm, quiet spells come and go'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-07T04:44:39Z
updated_at: 2026-12-14T20:09:00Z
parent: stimming-e35i
---


Tom, 2026-12-06: "new interaction -- if clicking on stellar surface more than 5 times in less than 6s -- it will switch to stormy -- it stays stormy for 40s before going back to active -- randomly quiet moments happen of up to 30s -- every 45 - 1m s".

- [x] Six taps on the surface in 6 s: Stormy for 40 s, then back
- [x] A quiet spell every 45 to 60 s, up to 30 s long
- [x] Activity eases between steps, no snap
- [x] Check live in the pane, console clean
- [x] Doc line in docs/toys/starchart.md
- [x] Tom approves live; commit and push (Tom, 2026-12-06: "ok")

## Summary of Changes

- Six taps on the star's surface inside 6 s bring Stormy (95) for 40 s; a new burst restarts the 40 s.
- A quiet spell (Quiet, 25) of 12 to 30 s comes every 45 to 60 s of drift.
- Activity eases over about 3 s; the Settings step stays the base.
- Code in starchart/main.js (stormTap, stepMood); doc row in docs/toys/starchart.md.
