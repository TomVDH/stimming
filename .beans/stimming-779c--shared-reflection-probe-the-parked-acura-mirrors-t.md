---
# stimming-779c
title: 'Shared reflection probe: the parked Acura mirrors the real lane'
status: in-progress
type: task
tags:
    - toy:eastvan
created_at: 2026-12-28T21:56:46Z
updated_at: 2026-12-28T21:56:46Z
parent: stimming-fyt4
---

Tom, 2026-12-28: "So -- do we have RTX reflections on the car on for instance", then "Yes" to a capture of the lane for the car.

The paint and the glass mirror the sky and a dark band only. A shared module draws the near scene in six directions from the car's place, filters it by roughness and gives it to chosen materials.

- [x] `shared/reflectprobe-tsl.ts` and its front `shared/reflectprobe-fx.ts`
- [x] Card: Reflection probe
- [x] East Van's View: the sedan takes it, with Dev rows; the driving car too
- [x] Looked at by day, at dusk, at night, in rain, driving, on both backends
- [x] Cost measured
- [x] Tests and docs
- [ ] Tom's look

## Facts, 2026-12-28

- A mirror ball beside the sedan showed the real garages, the fence, the pole with its wires, the pickup and the lawn, the same on WebGPU and WebGL2.
- Looked at on WebGPU at 13:00, 17:30, 19:12, 20:18 in rain, 22:00 and at the start of the drive; on WebGL2 at 13:00.
- Time, with Blender at work on the same graphics card, so take the shares and not the milliseconds: one face costs 4 to 8 % of a frame of 2016 by 1504, the filter 40 to 60 %. Each stands in a frame of its own.
- Not timed on a free machine or on a phone.
- The WebGPU half of the traced reflections is a job of the Transit hub chat. Tom: "instruct Transit Hub to get these out on webgpu".
