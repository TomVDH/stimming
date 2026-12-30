---
# stimming-nrzg
title: 'Volcano: the long hold, overpressure'
status: completed
type: task
priority: normal
tags:
    - toy:volcano
created_at: 2026-12-25T10:53:33Z
updated_at: 2026-12-25T10:58:58Z
parent: stimming-xexs
---

Step 2 of docs/plans/volcano-hands.md. Tom, 2026-12-25: 'Yes, next: long hold'.

- [x] Holding on past 2.5 s builds overpressure for 9.5 s more; at 12 s the mountain blows by itself
- [x] The ground shakes in slow, stronger waves
- [x] Red cracks open round the crater, and cool after the blast
- [x] The clouds above turn red
- [x] The village lamps sink and come back, over a second or more
- [x] Overpressure makes a bigger blast, bigger rings and a bigger head of ash
- [x] Reduced motion: no shaking, no lamp waves
- [x] Seen at each stage; frame cost measured
- [x] Tom's look: 'Yes, next: dark village' (2026-12-25)

## State, 2026-12-25

`W.over` is the overpressure and `W.wound` follows it and heals with a time of 12 s; the ground (`cracks()` in `scene.js`) and `clouds.js` read it as `uWound`. A plain full hold now makes rings at 0.65 of their first strength, as the design says; overpressure takes them to 1.25.

Fixed on the way: speckled dark bands in lit clouds. The march bisected its entry over one short step, after a long skip through clear air.

Cost, paired timing, lower quartile: clouds 2.0 ms with the red light and 2.2 without; the scene 1.3 and 1.2.

Seen in stills: 2.5, 5, 6 and 11.6 s of hold; the blast at 0.25, 9 and 35 s; evening, morning, and a storm at night. The burst at the end of a hold was run in the page. Not seen in motion: the hidden pane ran at a few frames a second.

## Summary of Changes

Overpressure past 2.5 s: slow shaking, cracks, red clouds, sinking lamps, a burst at 12 s, and a bigger blast with stronger rings.
