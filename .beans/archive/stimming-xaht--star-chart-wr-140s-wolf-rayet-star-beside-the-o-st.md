---
# stimming-xaht
title: 'Star Chart: WR 140''s Wolf-Rayet star beside the O star, rounder shells; Fomalhaut''s belt at its sky angle'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-07T07:35:40Z
updated_at: 2026-12-14T20:07:16Z
parent: stimming-e35i
---


Audit pair 16 (stimming-4vft low rows).

- [x] WR 140: the Wolf-Rayet star as a small disc 1.6 R from the O star, not to scale
- [x] WR 140: the shells' superellipse power 2.2 (was 2.6), so they read rounder (Tom: 'outlines look like squircles')
- [x] Fomalhaut: the belt's long axis at position angle 336 degrees; the full view stands 2.8 back (was 2.4) so it frames
- [x] Stills; Tom judges live
- [x] Doc lines

## Summary of Changes

main.js COMPANIONS: `wr140: [{ r: 1.6, ang: 0.6, light: 3, ramp: 2.6, size: 0.2 }]`; the drawn disk is the O star, and the shells are not to scale, so the WR star sits close in. render.js: shell power `pw = 2.2`. sun.js fomalhaut: ring angle 1.15 (was 0.27), centre (0.23, 0.52) turned with it, reach 2.8. Tom: 'Softer, 2.2', then 'Good, commit pair 16'.
