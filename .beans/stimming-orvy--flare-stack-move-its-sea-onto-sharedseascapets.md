---
# stimming-orvy
title: 'Flare stack: move its sea onto shared/seascape.ts'
status: in-progress
type: task
priority: normal
created_at: 2026-12-10T00:13:49Z
updated_at: 2026-12-14T00:55:15Z
---


Flare stack still wires the sea parts by hand (sea.ts, world.ts, loop.ts, crestspray.ts). shared/seascape.ts composes the same parts for the FX lab Ocean card; Flare stack should become its second caller. Needs: the rogue wave and the rig's flame, bolt and haze light as host hooks on the bundle, and a same-frame check (1/255) against today's Flare stack.

2026-12-10: the bundle now also carries the foam field (Foam model Simulated), waves, chop and clear-sky multiples. Flare stack still wires the parts by hand; the surface part carries fix A already.

## 2026-12-13: the full new ocean (Tom: 'flare stack and albedo will receive the full new ocean now')

- [x] Step 1: createSeascape with fine, fluid and legs; own FFT and fluid wiring removed (needs stimming-2p19)
- [ ] Step 2: the foam field on (Foam model Fluid: fluid round the rig, field beyond)
- [ ] Step 3: Spindrift and splash plumes on; crestspray.ts removed
- [ ] Headless Edge screenshot after each step
- [ ] docs/toys/flarestack.md updated
