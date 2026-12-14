---
# stimming-7t7a
title: 'Volume noise (TSL): shared/volnoise-tsl.ts, the billow noise for WebGPURenderer'
status: completed
type: task
created_at: 2026-12-14T09:09:49Z
updated_at: 2026-12-14T09:09:49Z
---

Tom, 2026-12-14: 'Yes split them up -- keep it efficient'.

shared/volnoise-tsl.ts: volAt from volnoise.ts word for word as TSL, baked once into a tiled 2D atlas with a one-texel wrap border (3D targets do not draw on the WebGL2 fallback), and a trilinear read that tiles. Star Chart's TSL volume draws the dust puffs round VY CMa and WR 124 with it.

- [x] shared/volnoise-tsl.ts, built to .js
- [x] Star Chart TSL dust puffs
- [x] test; shared/AGENTS.md row

## Summary of Changes

shared/volnoise-tsl.ts: volAt as TSL, baked once into a bordered 2D atlas, with a tiling trilinear read. Star Chart's TSL volume marches the dust puffs (VY CMa, WR 124) with it, and the final pass keeps their cover over the disk. VY CMa checked clean on WebGPU against the old renderer.
