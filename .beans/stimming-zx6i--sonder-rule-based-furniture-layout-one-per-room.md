---
# stimming-zx6i
title: 'Sonder: rule-based furniture layout, one per room'
status: in-progress
type: task
priority: high
tags:
    - toy:sonder
created_at: 2026-12-17T17:56:43Z
updated_at: 2026-12-17T17:56:43Z
parent: stimming-msj1
---

Tom, 2026-12-17: 'Build the layout' (yes to the shared change; screenshots before anything goes live).

- [x] One layout per room, computed in JS before drawing; pieces placed in order, each claims its space
- [x] Shader draws the finished layout and picks no furniture itself
- [x] Art, lamps, people and doorways respect the claims
- [x] Test over many seeds: zero collisions
- [x] Contact sheet and docs follow
- [x] Frame time measured before and after
- [ ] Before and after screenshots for Tom; no merge to main before his yes

## Notes

- Frame time, all rooms lit, corner tower at 1532 x 978: 8.0, 10.2, 10.2, 10.8, 9.8 ms before; 8.3, 10.4, 10.6, 11.2, 10.0 ms after.
- Contact sheet: each cell is a still picture; the cell under the pointer moves (Tom, 2026-12-17: 'constantly flashing').
