---
# stimming-la07
title: 'East Van alley: visible cross streets with traffic'
status: completed
type: task
priority: normal
tags:
    - toy:wires
created_at: 2026-12-27T23:32:58Z
updated_at: 2026-12-27T23:45:05Z
parent: stimming-fyt4
---

Tom, 2026-12-27: "need to see visible cross streets ith traffictoo", then "Build the cross streets".

- [x] The first street and the Drive show in the lane: open corner lots, pale walks across the lane, curbs, street lamps
- [x] Parked cars, and moving cars on all five streets, from the shared vehicles and the shared traffic sim
- [x] A trolleybus on the Drive
- [x] Head and tail lamps at night
- [x] Reduced motion stands still, and the page still rests 60 s after the last touch
- [x] Traffic rows in the Dev sheet, tests, docs

## Summary of Changes

- `eastvan/blender/build.py`: two open lots before the first street and before the Drive, walks across the lane, far curbs, corner lamps, trolley wires, 14 parked cars, and the lanes for the page.
- `eastvan/alley-traffic.js`: the drivers on ten lanes (`shared/trafficsim.ts`), the far cars and the trolleybus (`shared/vehicles/`), the parked cars, and the headlamps.
- The lamps of the cross streets light only the streets and the cars (`lightsNode`). As lights of the whole scene, four lamps took a frame from 24 ms to 57 to 75 ms.
- Checked: noon, golden and night on WebGPU, rain at night, dusk on WebGL2. With reduced motion no car moves. At rest no frame draws.
