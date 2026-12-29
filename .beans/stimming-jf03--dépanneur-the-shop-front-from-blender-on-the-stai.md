---
# stimming-jf03
title: 'Dépanneur: the shop front from Blender, on the stair trial''s branch'
status: completed
type: task
priority: normal
tags:
    - toy:depanneur
created_at: 2026-12-28T09:46:16Z
updated_at: 2026-12-28T21:47:18Z
parent: stimming-sayr
---

Tom, 2026-12-28, after the stair trial (stimming-93ug): "Do the shop front".

It stays on feature/stimming-93ug, behind ?stair. The live toy does not change.

- [x] Model the shell: bulkheads, pilasters, frames, canopy, light boxes, door, steps
- [x] Settled snow on the canopy, the sills, the steps and the fixtures
- [x] Baked light in the same five groups
- [x] The glass, posters, prints, neon and stock stay live
- [x] B swaps today's front with the Blender one
- [x] Compare the seven views and the closing hour
- [x] Tom's verdict: "Make it normal" (2026-12-28)

## Result (2026-12-28)

- The shop front and its snow: 89,484 triangles in one draw, against 3,908 in 12 meshes today. `shop.bin.gz` is 0.92 MB. The whole trial is 2.26 MB.
- Clearing the material slots of a mesh in Blender sets each face to material 0: the bake then paints all of it green. build.py keeps the slots.
- The first load in a fresh tab started on WebGL2 once, on a busy machine. The next two started on WebGPU. The cause is not known.
- Checked by eye: the seven views, the close views, 21:00 and 23:15, on WebGPU; one close view on WebGL2. Not checked: a phone. The frame time is in stimming-93ug: no cost on the Mac.
