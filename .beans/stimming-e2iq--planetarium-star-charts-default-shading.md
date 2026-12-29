---
# stimming-e2iq
title: 'Planetarium: Star Chart''s default shading'
status: in-progress
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T03:01:16Z
updated_at: 2026-12-14T20:07:25Z
parent: stimming-f492
---


Tom, 2026-12-06: 'can we get the exact same default shading options from star chart here as well -- grain etc etc'. Port Star Chart's final-pass defaults (starchart/render.js) into TSL in planetarium/src/view/post.ts, marked K. One part at a time, each with its Dev row, for Tom's look.

- [x] Grain: gaussian, PCG3D and Box-Muller, one CSS pixel, 24 frames a second
- [x] Colour split toward the edges
- [x] Lens dirt round bright light only
- [x] Halation
- [x] Highlight roll-off to white (2026-12-09: Star Chart's 0.35 warm-white mix, Dev Post row Roll-off; build and check pass, pane clean; waits Tom's look)
- [ ] Vignette
- [ ] Bloom
- [ ] ACES (Narkowicz fit, exposure 0.4, gamma 1.4)

## Progress 2026-12-09

Ported Star Chart's highlight roll-off into planetarium/src/view/post.ts after the wavelength filter and before the grain: luminance dot(c, 0.3/0.55/0.15), smoothstep 0.75 to 1.02, 0.35 toward vec3(1, 0.98, 0.94). Added the Post slider Roll-off (0 to 3, default 1) and wired it in main.ts. The idle bypass now includes roll. npm run build and npm run check pass; the pane loads clean. Tom judges the look next.
