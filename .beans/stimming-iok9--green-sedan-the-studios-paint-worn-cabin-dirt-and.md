---
# stimming-iok9
title: 'Green sedan: the studio''s paint, worn cabin, dirt and mud in the shared car'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-28T22:34:08Z
updated_at: 2026-12-28T22:36:35Z
parent: stimming-4g2k
---

Tom, 2026-12-28: "commit to the designate projects our models and work".

The car's own project has the full build. This bean brings the same state into the shared car, on top of `feature/stimming-fyt4`, which already holds the model of that afternoon.

- [x] Level 1 of the newest export: the lip over the dials tilts up. 5.3 MB, 2.6 MB gzip
- [x] The metallic paint of the studio, with smaller flakes (WebGL2)
- [x] The grain and the wear of leather, plastic, carpet and castings (WebGL2)
- [x] Dirt and mud with one strength, `GRIME` in `car.ts` (WebGL2). 0 is clean, and it starts at 0
- [x] Both back seats have the same headrest, as page 20-56 of the workshop manual draws them; Tom: "back seats wtf lolmao"
- [x] The tan of the cabin is even, on WebGL2 and WebGPU; Tom: "also the interior looks dirty wtf"
- [x] The miniature for far cameras, 12,863 triangles, as `tools/compact-sedan/compact-sedan-miniature.glb`. No toy loads it yet
- [x] The invented plate stays
- [x] Type check of `shared/`, and 23 of 23 tests of the vehicles. Seen on the Vehicles card on WebGL2, clean and dirty: 31 draw calls, 262,080 triangles
- [x] The merge meets the open lines of `stimming-er77` in `METAL_COAT` and `THROUGH` of `car.ts`. The paint and the dirt then need the names of three.js 0.186 too: `diffuseContribution` and `specularColorBlended`. Done 2026-12-28: all 74 shaders of the car compile on three.js 0.170 and 0.187, with `GRIME` at 0.5
- [x] The merge: Tom picked it on 2026-12-28, before his look (PR 254)
- [ ] Tom's look at the car

Not here: the same looks in TSL for WebGPU.
