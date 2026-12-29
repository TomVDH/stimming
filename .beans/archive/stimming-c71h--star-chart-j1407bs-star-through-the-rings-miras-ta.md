---
# stimming-c71h
title: 'Star Chart: J1407b''s star through the rings; Mira''s tail and bow at the full view'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-07T07:08:12Z
updated_at: 2026-12-14T20:09:49Z
parent: stimming-e35i
---


Audit pair 14 (stimming-4vft low rows).

- [x] J1407b: the rings over V1400 Centauri take up to 0.8 of its light and glow at a quarter, backlit
- [x] Mira: the bow and tail show at 0.45 on the full view, 0.8 from x2.5; the bow 1.5 times brighter
- [x] Stills at the full view and x3
- [x] Tom judges live
- [x] Doc lines

## Summary of Changes

render.js: J1407b's ring shadow on the disk is `clamp(tau * 0.8, 0, 0.8)` (was 0.82, 0.92), and the ring glow over the disk drops to a quarter, so the star shows banded at the full view. Mira (runaway kind 3) takes `mix(0.45, 0.8, smoothstep(0, 0.35, uCam.w))` (was 0 at the full view), and `miraTail`'s bow weight is 1.8 (was 1.2). Tom: 'Good, commit pair 14'.
