---
# stimming-um9j
title: 'Sonder WebGPU: picture chain on the shared TSL twins, Dev rows, parity, default flip'
status: in-progress
type: task
priority: normal
created_at: 2026-12-18T21:55:17Z
updated_at: 2026-12-19T11:55:59Z
parent: stimming-46nv
---


Slices E and F of docs/plans/sonder-webgpu.md. After A to D.
- [ ] Film, bokeh, flare, grade from the shared TSL twins
- [ ] Dev rows for every shared module
- [ ] Names and lives, Slow TV, eggs, PSX look
- [ ] Parity pictures against the WebGL toy
- [ ] Tom decides the default

## Picture chain (2026-12-19)

- sonder/gpu/post.js: pass, bloom (three BloomNode), ACES and sRGB, SMAA. Lab: sonder/gpu/lab-post.html.
- Lab, same stages as WebGL: mean 0.81/255 (WebGPU), 0.80 (?gl). Whole WebGL chain: 13.05/255, 24% darker.
- Missing: three-post's bokehPass, bloomPass look and filmGrade have no TSL twin. Asked the lead for shared/three-post-tsl.ts.
- WebGL toy has no shadow maps, screen AO or GI; only the room shader's analytic AO.
