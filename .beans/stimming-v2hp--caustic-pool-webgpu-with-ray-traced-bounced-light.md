---
# stimming-v2hp
title: 'Shared: ray-traced bounced light on WebGPU, for Rose window and Caustic pool'
status: draft
type: spike
priority: normal
created_at: 2026-12-24T05:50:25Z
updated_at: 2026-12-24T05:52:11Z
parent: stimming-e74b
---

Tom, 2026-12-23: "can we make this toy webgpu raytracing gi" (Caustic pool), then "I am also talking about rose glass" (Rose window).

Two toys want it, so it is one shared effect with an FX lab card (`docs/standards/shared-fx.md`), not two copies.
WebGPU in a browser has no hardware ray tracing. The rays run in a compute shader. Both toys suit it: their scenes are formulas, not large models.

**Rose window first.** Its room stands still, so the light can gather over many frames. Its own code is about 1,800 lines, and it already describes its room as `giMap`, `giAlbedo` and `giLight` for `shared/probegi.ts`. Today's bounced light is a coarse grid of probes, baked once. Rays per pixel would give sharp colour near the glass patches, and soft contact shade under the pews.

**Caustic pool second.** Blue tile light on the walls, caustic light that bounces up, lamp light that fills the pool at night. It is about 2,500 lines, its water moves every frame, and the shared caustics needs a WebGPU version. Decide it before the ten pools (stimming-k6sa), so no pool is built twice.

- [ ] An FX lab card: the Probe GI test room, ray-traced on WebGPU, beside Probe GI
- [ ] Frame time on the laptop and on a phone
- [ ] What a browser with no WebGPU shows (Probe GI in Rose window)
- [ ] Tom's look at the card
- [ ] Tom decides: Rose window moves to WebGPU, or stays
- [ ] The same decision for Caustic pool
