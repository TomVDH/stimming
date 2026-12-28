---
# stimming-ps2z
title: 'Shared vehicles: traced reflections and sun shadows on WebGPU, on the Vehicles card'
status: in-progress
type: task
created_at: 2026-12-28T22:12:13Z
updated_at: 2026-12-28T22:12:13Z
parent: stimming-wvxe
---

Step 1 of `stimming-wvxe`. Tom, 2026-12-28: "The whole toy".

- [x] `trace-tsl.ts`: the rays, on the tables of `trace.ts`
- [x] `pass-tsl.ts` and `mirror-tsl.ts`: the small picture, and the node materials that read it
- [x] `cars-tsl.ts`: many cars on WebGPURenderer, with the calls of `makeVehicles().cars()`
- [x] The Vehicles card opens on WebGPU for the cars, with two cars beside the first one
- [x] 16,384 rays through both halves, over 42 leaning cars: the same colours, normals and shadows, on WebGPU and on the WebGL2 backend
- [ ] Tom's look
- [ ] Frame time on a quiet Mac, and a phone

## Limits

- Buses, trams, trains and ships have no WebGPU half: `kit.ts` patches GLSL. The card draws them on WebGL2.
- The rare car always shows its close-up model on WebGPU.
- The pearl finish and the metal paint of `car.ts` are WebGL2 only. `looks-tsl.ts` on `feature/stimming-fyt4` has the metal.
