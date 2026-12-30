---
# stimming-avwr
title: 'Shared vehicles: the green sedan''s newer model, and its paint and lamps on WebGPU'
status: completed
type: task
created_at: 2026-12-28T19:39:15Z
updated_at: 2026-12-28T19:39:15Z
parent: stimming-9y5h
---

Tom, 2026-12-28, on the East Van View: "we did some model updates -- is the latest in here?" and "headlights are pale and dont seem to do subsurface here". To the question of bringing in the 27 December car and building those shaders for WebGPU: "Yes, do the car".

## Todo

- [x] Pack the export of 27 December as level 1 (step 6)
- [x] The metallic paint in TSL
- [x] The lamp ribs, the plastic that passes light and the clear covers in TSL
- [x] The East Van View uses them in place of its plain values
- [x] Look at the car against the photos, on WebGPU and WebGL2, day and night
- [x] Docs, wiring and tests

## Summary of Changes

- The marks are in `car.ts` (`userData.look`); the shaders are in the new `looks-tsl.ts`. `car.ts` and `rig-tsl.ts` came from `main` first, so the branch merges clean.
- The numbers of the paint and the tail lamps start from the newest car viewer, not from the older GLSL in `car.ts`. Checked by eye against photos 43, 50 and 52.
- Under a clear coat the flakes get no white edge (F90 0.12). With 1 the doors looked like grey primer.
- Robot car park keeps its look: `rigCar()` needs `looks: true`.
- Checked on WebGPU at 13:00, 17:30, 18:42, 19:36 and 22:00 and while it drives; on WebGL2 at 13:00 and 22:00. One frame of 2000 x 2000 took about 20 ms with and without the looks.
- Not done: the tread and the pearl finish on WebGPU, and the car set that was paused on 2026-12-28 (smoother panels, new dashboard, dirt).
