---
# stimming-b15g
title: Explosion on WebGPU
status: in-progress
type: task
priority: normal
created_at: 2026-12-25T01:16:28Z
updated_at: 2026-12-25T10:46:01Z
---

Tom, 2026-12-24: 'this is for webgpu dawg -- this is a webgpu shader first', then he picked 'Explosion on WebGPU'. It runs on fluid3d-tsl.ts and billows-tsl.ts (stimming-ewsk).

- [x] The timelines in a file of their own, for both backends
- [x] shared/explosion-tsl.ts, from separate parts: sources, flame, mist, shock wave
- [x] Nuclear, desert, ocean and underwater on WebGPU
- [ ] The other kinds on WebGPU: their scenes, debris as a shared part, and the wall, inward air, paint and airless dust
- [x] Card: Backend switch, opens on WebGPU
- [x] Desert keeps the look, and ocean gets a domed cap in place of the saucer

Tom, 2026-12-24, mid-way: 'So how is this modular for lets say a ful lfeatured nuke effect -- what does billows do -- what does explosion do -- it is not makig sense -- wht does flui 3d do'. Proposed to him: Explosion becomes the director alone, and each thing you see is a part of its own (gas, smoke, fire, shock wave, mist rings, ground dust, debris). Today fire, shock, mist and dust sit inside explosion.ts, and the debris sits in the card.

Tom, same day, after the weather audit: 'Nuke first'. So: the nuclear kinds on WebGPU, from separate parts, then the other kinds.

Tom, looking at it: 'the mushroom looks coically like a saucer'. The ocean cap spreads into a flat disc at its hard ceiling. Give it the soft ceiling and the latent heat that desert has; keep the stem, the shrouds and the rings.

Also open here: `shockwave-tsl.ts` has no slope version of the dust ring. WebGL2 has `SLOPE_GLSL` (stimming-0nfr); it needs the Eruption's scene on WebGPU to be seen.
