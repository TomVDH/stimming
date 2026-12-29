---
# stimming-ewsk
title: 'Smoke modules by purpose: billows as a shared part, then flames'
status: in-progress
type: task
priority: normal
created_at: 2026-12-25T00:55:21Z
updated_at: 2026-12-25T01:03:12Z
---

Tom, 2026-12-24: 'sort the smoke modules by purpose, billows first'. The table he saw: move gas (fluid2d, fluid3d), light smoke (smoke), shape billows (split out of explosion), flames (fire, oilfire: one look on WebGPU and WebGL), ready effects (explosion, jet, smoke2d).

- [x] shared/billows.ts and its front; Explosion and Volcano run on it, same picture
- [x] shared/billows-tsl.ts and shared/fluid3d-tsl.ts: the main version, on WebGPU
- [ ] Explosion on WebGPU, on those two
- [ ] shared/flame.ts: the fuel flame out of Explosion, same picture
- [x] FX lab card Billows
- [x] The purpose map in docs/standards/shared-fx.md and shared/AGENTS.md

Tom, same day: 'this is for webgpu dawg -- this is a webgpu shader first'. So WebGPU (TSL) is the main version, and WebGL2 is the twin.

fire.js's emitters read the dye before it moves, so smoke that lasts piles up at the source. Fire hides it (its smoke goes in 2 s); a lasting column does not. So the WebGPU billows get a gas of their own to ride: shared/fluid3d-tsl.ts, the WebGPU twin of fluid3d.ts, with hooks for the source and the dye. Explosion needs the same one later.

## State, 2026-12-24
Billows run on WebGPU (`billows-tsl.ts` on `fluid3d-tsl.ts`) and on WebGL2 (`billows.ts`). The Billows card opens on WebGPU and switches between them. A step and a frame take about 9 ms together at 1.1 million pixels, with 1.3 million gas cells. Explosion's picture on WebGL2 is the same to the pixel (desert, oil, eruption). WebGPU's creases are a little paler than WebGL2's. Next: Explosion on WebGPU, then the flames.
