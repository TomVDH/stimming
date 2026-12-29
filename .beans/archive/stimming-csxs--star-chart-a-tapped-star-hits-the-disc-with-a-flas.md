---
# stimming-csxs
title: 'Star Chart: a tapped star hits the disc with a flash and a ripple'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-06T19:00:51Z
updated_at: 2026-12-14T20:12:08Z
parent: stimming-e35i
---


Tom, 2026-12-06: the black hole tap interaction needs refining. He picked T1: make the tap feel like a hit.

When a dropped star tears, a short flash lights the tear point and a ripple of light runs out through the disc and the clouds, then fades.

- [x] Hit uniform from the tear event: point, age, strength
- [x] Disc and clouds brighten in an expanding ring, with a short core flash
- [x] Calm softens it; reduced motion keeps a gentle ripple only
- [x] Doc lines
- [x] Show, Tom looks

## Summary of Changes

- A tear event sets the hit: tear point, age, strength (`uHit`, `uHitCore`).
- `holeHit` in the hole shader brightens the disc and clouds: a 0.22 s core flash, then a ring at six radii a second that fades over about four seconds.
- Calm halves it; reduced motion keeps a gentle ring and no flash. The loop stays lively while a hit lasts.
