---
# stimming-orvy
title: 'Flare stack: move its sea onto shared/seascape.ts'
status: todo
type: task
created_at: 2026-12-10T00:13:49Z
updated_at: 2026-12-10T00:13:49Z
---

Flare stack still wires the sea parts by hand (sea.ts, world.ts, loop.ts, crestspray.ts). shared/seascape.ts composes the same parts for the FX lab Ocean card; Flare stack should become its second caller. Needs: the rogue wave and the rig's flame, bolt and haze light as host hooks on the bundle, and a same-frame check (1/255) against today's Flare stack.

2026-12-10: the bundle now also carries the foam field (Foam model Simulated), waves, chop and clear-sky multiples. Flare stack still wires the parts by hand; the surface part carries fix A already.
