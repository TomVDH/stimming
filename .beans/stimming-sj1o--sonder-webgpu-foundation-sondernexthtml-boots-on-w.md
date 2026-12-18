---
# stimming-sj1o
title: 'Sonder WebGPU: foundation, sonder/next.html boots on WebGPURenderer'
status: in-progress
type: task
priority: normal
created_at: 2026-12-18T21:55:15Z
updated_at: 2026-12-18T23:03:59Z
parent: stimming-46nv
---

Slice A of docs/plans/sonder-webgpu.md. Opus.
- [x] next.html with the 0.186.1 importmap, copied from galaxy/index.html
- [x] sonder/gpu/main.js boots through shared/backend.ts; ?gl takes WebGL2
- [x] Towers, slabs, concrete, rails draw with plain glass
- [x] Camera, opening shot and orbit work
- [x] sonder/gpu/README.md states the module contract
- [x] sonder/next.html is in the site's public list
- [x] Frame time measured and written in the plan

## Notes

- Four towers draw on both backends; String lights and balcony figures stay hidden until slice D.
- No slice owns the concrete and metal grain (surfacePatch) yet.
