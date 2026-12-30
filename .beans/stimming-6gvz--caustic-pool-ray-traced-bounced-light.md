---
# stimming-6gvz
title: 'Caustic pool: ray-traced bounced light'
status: completed
type: task
priority: normal
tags:
    - toy:pool
created_at: 2026-12-24T08:03:46Z
updated_at: 2026-12-24T09:07:28Z
parent: stimming-nrme
---

Tom, 2026-12-24: "Start Caustic pool", his answer to "Shall I start the ray-traced light in Caustic pool?". Tom, 2026-12-23: "can we make this toy webgpu raytracing gi".

The light on the tiles bounces through the water: `shared/raygi.ts` on WebGPU. The water, the caustics and the view stay on WebGL2.
The rays start from the tiles, not from the camera. So a turn of the camera or a ripple needs no new light.
The shared changes belong to stimming-v2hp.

- [x] `shared/raygi.ts` lights a map of surfaces, and dims the light on its way through water
- [x] The way from WebGPU to WebGL2 is one shared module; Rose window uses it with the same picture
- [x] All three pools, by day and by night
- [x] Balls, anvils and kettlebells give shade and colour to the bounced light
- [x] A still pool sends the GPU no rays
- [x] No WebGPU, or a touch screen: the look of today
- [x] The Dev sheet shows the module's rows
- [x] Frame time on the laptop
- [x] Tom's look (2026-12-24: "Looks right")

## Result (2026-12-24)

| Pool, on the laptop | GPU time of the rays, a frame |
|---|---|
| Light gathers, no things | 1.1 ms |
| Day turns to night | 0.7 to 1.9 ms |
| Six things fall in | 2.0 to 2.6 ms |
| Things move, day turns | 2.3 to 3.0 ms |
| Still | 0: no rays are sent |

The pool holds 60 fps in each case. No phone is measured, so touch screens keep the old look.
The rays see calm water: ripples do not move the bounced light.
A lost WebGPU device turns the model to Off, and a new pick starts it again.
Rose window: the shader code of the rays is the same text before and after the change.

## Summary of Changes

Caustic pool has ray-traced bounced light on its tiles, in all three pools, by day and by night. The rays run on WebGPU through `shared/raygi.ts`; the water and the view stay on WebGL2. `?gi=off` shows the old look. Touch screens and browsers with no WebGPU keep it.
