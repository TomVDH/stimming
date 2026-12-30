---
# stimming-rq5v
title: 'Dépanneur: mistier windows, stronger glow, varied foot traffic and visible roof gusts'
status: completed
type: task
priority: normal
tags:
    - toy:depanneur
created_at: 2026-12-22T20:40:24Z
updated_at: 2026-12-22T20:51:50Z
parent: stimming-sayr
---

Tom wants heavier condensation, a small increase in the shop glow outside, more realistic visitor paths, and visible gusts lifting snow from cars and roofs.

- [x] Tune the window mist and exterior glow
- [x] Vary approaches, destinations and timing
- [x] Make roof and car lift visible in gusts
- [x] Check the scene and update PR #217

## Summary of Changes

Rebaked the Wet pane map with more mist near the seals. Shop fog glow now starts at 0.39. The 13 customers use both sidewalks and two crossings, four shopping routes and different paces. Powder scatters light and lifts in patches as the fog gust reaches each roof. Checked Film in WebGPU and WebGL2 at desktop and both phone sizes. All 56 toy tests and scoped TypeScript pass.

NEXT: Tom judges the gusts from Crossing and the visitor mix at 22:44 in PR #217.
