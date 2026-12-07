---
# stimming-e2iq
title: 'Planetarium: Star Chart''s default shading'
status: in-progress
type: task
priority: normal
created_at: 2026-12-07T03:01:16Z
updated_at: 2026-12-07T03:24:24Z
parent: stimming-f492
---

Tom, 2026-12-06: 'can we get the exact same default shading options from star chart here as well -- grain etc etc'. Port Star Chart's final-pass defaults (starchart/render.js) into TSL in planetarium/src/view/post.ts, marked K. One part at a time, each with its Dev row, for Tom's look.

- [x] Grain: gaussian, PCG3D and Box-Muller, one CSS pixel, 24 frames a second
- [x] Colour split toward the edges
- [x] Lens dirt round bright light only
- [ ] Halation
- [ ] Highlight roll-off to white
- [ ] Vignette
- [ ] Bloom
- [ ] ACES (Narkowicz fit, exposure 0.4, gamma 1.4)
