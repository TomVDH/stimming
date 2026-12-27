---
# stimming-qdi5
title: 'S 4417 b: inner frame materials, buckling and pressure cracks'
status: in-progress
type: task
priority: normal
created_at: 2026-12-27T07:18:02Z
updated_at: 2026-12-27T07:41:04Z
parent: stimming-xznd
---

Tom, 2026-12-27: "inner frame pbr and buckle / pressure crack effect". One visual change at a time. Tom judges each one before the next.

- [x] Before stills: -20 km, first stress, -400, -575, -620 km, crush
- [x] Report the plan to the Shader bench session
- [x] Step 1: metal and ceramic for the frame, rails and liner
- [x] Step 1: both backends, tests, frame cost
- [ ] Tom judges step 1
- [ ] Step 2: thick metal bows, holds, folds; stress marks at the crease
- [ ] Tom judges step 2
- [ ] Step 3: cracks start at the seat, creep, stop, branch; depth and light in the fracture
- [ ] Tom judges step 3

## Step 1, 27 December

`shade()` in `cabin.ts` is new: the pane is a polygon area light, six rays follow the brushed lobe to the sky, the rear slit is a strip light. Brushed metal band and seat, ground ceramic sill, graphite gaskets, wear, soot, scorch, oxide colour above 500 K. Geometry, buckling and cracks are unchanged.

Cost, my timing with `__gg.gpuBench`, WebGPU, 2,075 x 1,157, -620 km, one tab, shared GPU: 12.9 ms before, 13.7 after. The first version ran at 24 to 26 ms. Three changes together fixed it, not timed one by one: the pane's corners are written out (naga copied a constant array for each read in a loop), a cheaper edge test for the reflections, and no reflection rays on the flat of the band.

Checked: WebGPU and WebGL2 at -20 and -620 km, WebGPU at -96, -205, -400, -575 km and the crush. Not checked: a phone, a narrow window, reduced motion, a full dive in motion.

Stills: `docs/qa/gasgiant/cabin-materials-2026-12-27.jpg`.

NEXT: Tom judges step 1, then step 2, the buckling.
