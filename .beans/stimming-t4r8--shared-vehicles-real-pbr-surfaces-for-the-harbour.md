---
# stimming-t4r8
title: 'Shared vehicles: real PBR surfaces for the harbour ferry'
status: completed
type: task
priority: normal
created_at: 2026-12-28T02:46:46Z
updated_at: 2026-12-28T09:30:37Z
parent: stimming-yjbi
---

Tom, 2026-12-27: "can we seriously pbr the seabus btw -- is this part of our shared vehicle?"

The ferry is `shared/vehicles/ferry.ts`. Today each part has one flat roughness and metalness, and mirrors a plain room.

- [x] Tell the sessions of `shared/vehicles/` and the Shader bench before the first shader edit
- [x] Marine paint: a clear coat, plates and welds that show in the reflections, faint streaks under edges, a wet and stained band at the waterline
- [x] Bare aluminium, anti-slip deck, rubber and antifouling paint, each with its own roughness and small relief
- [x] Glass that mirrors at a flat angle
- [x] Open sky and water to mirror, in place of the room
- [x] No other vehicle changes by one pixel: the new surfaces are asked for by a body, and the others keep their materials
- [x] The Vehicles card shows it; tests and docs name it
- [x] Checked by eye against photographs, by day, at dusk and in the rain; frame time
- [x] Tom looks

Tom, 2026-12-27, "ok" to the plan with the new ship surfaces in `shared/surfaces-gl.ts`. The WebGPU half (`surfaces.ts`) waits for a WebGPU toy with a ship.

## Summary of Changes

The ferry has the shared PBR surfaces of a ship. Tom went on: 'Good, build the trains'.
