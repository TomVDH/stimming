---
# stimming-s5qw
title: 'Sonder: North Shore mountains, inlet and far skyline'
status: completed
type: task
priority: normal
tags:
    - toy:sonder
created_at: 2026-12-18T00:03:11Z
updated_at: 2026-12-18T07:33:47Z
parent: stimming-msj1
---

Redo Sonder's far background: North Shore mountains from open elevation data, the inlet and ground, and the far Megacity with tarps and cranes. Files: sonder/northshore.js, the ground and far city part of makeField in sonder/field.js.

- [x] Mountains from DEM, night look, ski runs, house lights
- [x] Show mountains to Tom
- [x] Inlet and ground
- [x] Far skyline: tarps, cranes, scale cap
- [x] CREDITS, tests, commit

## Summary of Changes

- sonder/northshore.js: North Shore relief from Terrain Tiles (NRCan CDEM), pulled in to fit the far plane, heights x1.8; haze, snow line, lit runs, house lights; the inlet on shared/water.js. Two draw calls.
- sonder/field.js: city ground ends at the south shore, near black with a faint street grid; far Megacity towers eased to a 230 m soft cap.
- tools/sonder-dem*.mjs rebuild the data; CREDITS.md row.
