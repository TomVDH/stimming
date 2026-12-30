---
# stimming-eam3
title: 'Robot car park: GI from the shared screen light'
status: todo
type: task
tags:
    - toy:carpark
created_at: 2026-12-23T11:55:06Z
updated_at: 2026-12-23T11:55:06Z
parent: stimming-i9j0
---

Tom, 2026-12-23: "lets bring film mode and GI on here as well (shared fx)"

`shared/screenlight-tsl.ts` runs only on WebGPURenderer (three.js 0.186.1). The car park runs on it since `stimming-bvrq`.

- [x] Tom says yes to the move to WebGPURenderer
- [x] Move the renderer: surfaces, lamps, beacon, headlights, haze and the car rig in TSL, with the same look
- [ ] Bounce light, contact shade and reflections from `makeScreenLight`, with their Dev rows
