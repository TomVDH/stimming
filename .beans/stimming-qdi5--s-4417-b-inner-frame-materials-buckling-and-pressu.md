---
# stimming-qdi5
title: 'S 4417 b: inner frame materials, buckling and pressure cracks'
status: in-progress
type: task
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-27T07:18:02Z
updated_at: 2026-12-27T08:11:40Z
parent: stimming-xznd
---

Tom, 2026-12-27: "inner frame pbr and buckle / pressure crack effect". One visual change at a time. Tom judges each one before the next.

- [x] Before stills: -20 km, first stress, -400, -575, -620 km, crush
- [x] Report the plan to the Shader bench session
- [x] Step 1: metal and ceramic for the frame, rails and liner
- [x] Step 1: both backends, tests, frame cost
- [x] Tom judges step 1 (2026-12-27: "Yes, do the buckling")
- [x] Step 2: thick metal bows, holds, folds; stress marks at the crease
- [x] Tom judges step 2 (2026-12-27: "Yes, do the cracks")
- [x] Step 3: cracks start at the seat, creep, stop, branch; depth and light in the fracture
- [ ] Tom judges step 3

## Step 1, 27 December

`shade()` in `cabin.ts` is new: the pane is a polygon area light, six rays follow the brushed lobe to the sky, the rear slit is a strip light. Brushed metal band and seat, ground ceramic sill, graphite gaskets, wear, soot, scorch, oxide colour above 500 K. Geometry, buckling and cracks are unchanged.

Cost, my timing with `__gg.gpuBench`, WebGPU, 2,075 x 1,157, -620 km, one tab, shared GPU: 12.9 ms before, 13.7 after. The first version ran at 24 to 26 ms. Three changes together fixed it, not timed one by one: the pane's corners are written out (naga copied a constant array for each read in a loop), a cheaper edge test for the reflections, and no reflection rays on the flat of the band.

Checked: WebGPU and WebGL2 at -20 and -620 km, WebGPU at -96, -205, -400, -575 km and the crush. Not checked: a phone, a narrow window, reduced motion, a full dive in motion.

Stills: `docs/qa/gasgiant/cabin-materials-2026-12-27.jpg`.

Tom said yes to step 1 on 27 December.

## Step 2, 27 December

The frame bows to 768 bar, folds at 770 (rail) and 870 (cheek), and slips at 917. `frameBend()` gives the bow and the folds; `S.folds` snaps about 70% at once and settles over some seconds. Folds now stay on the way up. Normals follow the bent surface. Split, chipped ceramic and shed oxide replace the drawn crease line. Sounds, shake and thresholds are unchanged.

Cost: the cabin pass takes 1.9 ms, against 1.8 after step 1 (WebGPU, 2,075 x 1,157, -620 km, my rough timing).

Checked: WebGPU at -20, -599, -601, -626 km and the crush; a live fall through the rail fold; the way up; WebGL2 at -626. Not checked: a phone, reduced motion, sound against picture.

Stills: `docs/qa/gasgiant/cabin-buckle-2026-12-27.jpg` and `cabin-buckle-close-2026-12-27.jpg`.

NEXT: Tom judges step 2, then step 3, the cracks in the glass.

## Step 3, 27 December

`fracture()` in `cabin.ts` traces each crack as a wall through the ply: near edge, far edge, and a mirror face between them. The stages, depths, creep and sounds are unchanged. The crush uses darker, thinner broken edges in place of glowing lines.

A first version had lens-shaped side branches that looked like leaves. Side branches now cut part of the ply, thin out towards the tip and leave at 14 to 29 degrees.

Cost: the cabin pass takes 2.1 ms, against 1.9 after step 2 (WebGPU, 2,075 x 1,157, -620 km, my rough timing).

Checked: WebGPU at -26, -205, -400, -626 km and the crush, two held growth stages, WebGL2 at -626 km. Not checked: the cracks growing in a live dive, a lightning flash in a crack, a phone, reduced motion.

Stills: `docs/qa/gasgiant/cabin-cracks-2026-12-27.jpg`.

NEXT: Tom judges step 3. Then the bean can close.
