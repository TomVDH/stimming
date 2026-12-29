---
# stimming-v2hp
title: 'Shared: ray-traced bounced light on WebGPU, for Rose window and Caustic pool'
status: in-progress
type: spike
priority: normal
created_at: 2026-12-24T05:50:25Z
updated_at: 2026-12-24T08:17:50Z
parent: stimming-e74b
---

Tom, 2026-12-23: "can we make this toy webgpu raytracing gi" (Caustic pool), then "I am also talking about rose glass" (Rose window).

Two toys want it, so it is one shared effect with an FX lab card (`docs/standards/shared-fx.md`), not two copies.
WebGPU in a browser has no hardware ray tracing. The rays run in a compute shader. Both toys suit it: their scenes are formulas, not large models.

**Rose window first.** Its room stands still, so the light can gather over many frames. Its own code is about 1,800 lines, and it already describes its room as `giMap`, `giAlbedo` and `giLight` for `shared/probegi.ts`. Today's bounced light is a coarse grid of probes, baked once. Rays per pixel would give sharp colour near the glass patches, and soft contact shade under the pews.

**Caustic pool second.** Blue tile light on the walls, caustic light that bounces up, lamp light that fills the pool at night. It is about 2,500 lines, its water moves every frame, and the shared caustics needs a WebGPU version. Decide it before the ten pools (stimming-k6sa), so no pool is built twice.

- [x] The Probe GI card gets a Model pick: Probes, or Ray traced on WebGPU
- [x] Frame time on the laptop
- [ ] Frame time on a phone
- [x] What a browser with no WebGPU shows (Probe GI in Rose window)
- [x] Tom's look at the card (2026-12-23: "Start Rose window")
- [x] Tom decides: Rose window moves to WebGPU, or stays (it moves)
- [x] The same decision for Caustic pool (Tom, 2026-12-24: "Start Caustic pool"; only the bounced light moves to WebGPU)

Tom, 2026-12-23, on a new card: "DONT WE ALREADY HAVE A GI CARD". So there is no new card. The rays are a second model on the Probe GI card.

## Result (2026-12-23)

`shared/raygi.ts`, on WebGPU compute. In the test room it gives the same light level as Probe GI, with a true shade under the ball and no patches on the walls.

| Light picture | GPU time a frame |
|---|---|
| 50 % (344 x 543) | 3.6 to 4.9 ms |
| 100 % (687 x 1086) | 13.8 ms |

Tom’s laptop, 2 paths per pixel, 2 bounces. At 512 samples it stops: no frames, no cost. Rose window’s room costs more per ray: not measured. Caustic pool’s water moves each frame, so samples never gather there: the denoiser alone must carry it.

## Caustic pool (2026-12-24)

Built in stimming-6gvz. The samples do gather there: the rays start from the tiles and see calm water, so a ripple or a camera turn needs no new light. `raygi.ts` got `fade` and `place`; `raygi-gl.ts` is the shared way to WebGL2.
