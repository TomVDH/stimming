---
# stimming-shl1
title: 'Film on WebGL2: the camera blur reads empty mips and darkens the picture'
status: todo
type: bug
created_at: 2026-12-23T20:19:29Z
updated_at: 2026-12-23T20:19:29Z
---

`shared/film-gl.ts`, found on the car park (stimming-2392), 2026-12-23. Needs Tom's yes (hard rule 3).

A host that gives Film a camera gets black dots and a darker picture. Measured on a flat grey frame (128), 1024 x 576, shutter 0.55, finish off: still camera, mean 99, darkest 0; a 3 degree turn a frame, mean 117, darkest 68; with the fix, 128 and 128 in both cases. With no camera there is no error.

Cause: the taps in `FILM_FS` use `texture()` inside a branch and at jittered places, so the GPU picks a small mip. The mips of the input frame are never made in that pass.

- [ ] `textureLod(uSrc, place, 0.0)` in the three reads of the film pass
- [ ] A look at the toys that give a camera: Flare stack, Railgun, Sonder, Tarp wrap, Window seat
- [ ] The car park then gives Film its camera and the haze's depth, so a turn blurs
