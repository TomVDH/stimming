---
# stimming-aoo5
title: 'Planetarium: Saturn from inside the rings, a field of ice blocks'
status: todo
type: feature
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T07:09:57Z
updated_at: 2026-12-14T20:11:28Z
parent: stimming-f492
---


Tom, 2026-12-07: 'we still are lacking a shot or a cut from within saturns rings -- so we have blocks -- was that done at all?'. It was not: the rings are a slab with a radial profile, ringlets, wakes and glitter, and the plan (3b) left out a particle field.

## Scope
- A field of ring particles round the eye when it is in the ring plane: ice chunks from centimetres to house size, as the ring's own profile says (optical depth, colour, dust by radius).
- Seeded by position, so no compute pass is needed; instanced meshes on both WebGPU and WebGL2.
- Lit by the Sun, shaded by the planet, with the far rings and Saturn behind.
- A cut: inside the A ring, Saturn's limb beyond, the Sun low.

One visual change at a time; Tom judges each live.

Tom (2026-12-07): 'also the moon that wobbles on oe saturns rings -- also': Daphnis in the Keeler gap, its edge waves, as a second cut. Folds in stimming-964s.

- 2026-12-07: step 1 built, not committed: world/ringfield.ts (14,824 instanced blocks, 0.3 to 6 m, q 3, 120 m round the eye, scaled 1e4 about it), cut 'Inside the A ring' (near 1e-4). WebGPU and ?gl clean; 103 tests pass. Waits for Tom's look.

- 2026-12-07: Tom: 'Yes, commit' (step 1, the field and the cut). Next: Saturn's shadow on the blocks.

- 2026-12-07: step 2, blocks shade blocks (Tom: 'Blocks shade blocks', 'Yes, commit'). Saturn's shadow cannot show from this cut. Next: glitter.

- 2026-12-07: step 3, glitter (Tom: 'Yes, commit glitter'). Next: the cut raised over the layer at a low, wide angle (Tom: 'slightly above the ring at a villeneuvian angle'), then baked volumetric wisps.

- 2026-12-07: step 4, the cut Over the A ring with the slab floor (Tom: 'Yes, commit'). Next: baked volumetric wisps.

- 2026-12-07: step 5, baked wisps, the far band to 600 m, the over cut lowered to 15 m (Tom: 'Yes, commit'). Open: Saturn's light on the blocks; Daphnis waits for Tom's go.

- 2026-12-07: step 6, Saturn's light on the blocks at true strength (Tom: 'Yes, commit'). The light steps are done. Daphnis in the Keeler gap waits for Tom's go.

- 2026-12-07: Daphnis cut: the moonlet, the Keeler gap drawn sharp, in-plane edge waves (Tom: 'Yes, Daphnis', 'Yes, commit'). Not built: the gap's vertical waves and their shadows.

- Daphnis ridges: the edge waves rise 1.5 km, tilt the lit face and cast shadows (Tom: 'ok'). Next: a wider Daphnis cut, orbit round it, a time-driven warble, the full ring division.

- Orbit in cuts: a drag swings the eye round a cut's aim, the wheel moves it in or out; L, C or a world change leave (Tom: 'Yes, commit').

- Daphnis edges: the ridges are gone (their falloff drew 200 km patches); the Keeler edges ripple 3 km and taper toward the gap (Tom: 'finish').
- Left undone, not started: a time-driven warble; the photo match (a bulge at Daphnis, a streamer, fine ringlets); the full ring division (all named gaps).
