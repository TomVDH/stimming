---
# stimming-93ug
title: 'Dépanneur: a Blender trial of the curved stair and its wall'
status: completed
type: task
priority: normal
tags:
    - toy:depanneur
created_at: 2026-12-28T09:18:55Z
updated_at: 2026-12-28T21:47:18Z
parent: stimming-sayr
---

Tom, 2026-12-28: "How viable to spin this up in blender and improve significantly fideltiy for back export - incl precipitation", then "Build the trial".

The trial stays on a branch. The live toy does not change.

- [x] Remodel the curved stair, its landing and the wall bay behind them in Blender
- [x] Settled snow on the treads, rails and landing
- [x] Baked light, one share for each light level: street lamps, shop tubes, signs, neon, sky
- [x] `?stair` in the branch switches between today's stair and the Blender one, from the same camera
- [x] Compare the look, the file size, the triangles and the frame time
- [x] Tom's verdict: "Make it normal" (2026-12-28)

## Result (2026-12-28)

- The stair, landing, pipe and their snow: 93,792 triangles in one draw, against 17,740 today. Files: 1.04 MB for the model, 0.23 MB for the wall's light.
- The lamp in Blender matches three.js on a bare wall to 1 in 1,000.
- WebGPU and WebGL2 both draw it. The levels work: after 23:00 the shop's light leaves the stair and the wall.
- Frame time, stair and shop front together, WebGPU on the Mac, today against Blender, at 1129 x 1239: Street 23.4 and 22.6 ms, Stair 20.9 and 18.8 ms. At 821 x 901: Street 16.6 and 15.9, Shop 13.3 and 12.9, Stair 11.8 and 11.1. Each is the mean of four runs of 12 forced frames.
- The free loop on the street holds 30 frames a second with both, which is Film's own rate.
- The Shop close view at 1129 x 1239 gave no steady number.
- Forced frames need `renderer._nodes.nodeFrame.update()` before each one: without it three.js skips the scene and draws 4 triangles.
- Not checked: a phone.
