---
# stimming-y2w2
title: 'Planetarium: bake the aurora''s curtain noise into strips'
status: in-progress
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T08:33:11Z
updated_at: 2026-12-14T20:09:11Z
parent: stimming-f492
---


Speed change only: the aurora's curtain noise depends only on the bearing round the magnetic axis. Bake it into one 8192 x 1 strip per hemisphere once a render; each of the 56 march steps reads the strip, not five noise calls. Tom: 'Yes, aurora first' (2026-12-07).

- [x] Bake the strips on the GPU (TempNode, once a render)
- [x] A/B against the noise version: same picture (largest pixel difference 0.0005, light within 0.01 %)
- [x] Fix: a pass texture's level() clone dropped the uv; set the level in place
- [x] Time before and after: 3.4 ms to 0.7 ms a frame (1088 x 1498, Night crescent, WebGPU, 6 x 20 renders each, GPU sync)
- [x] WebGL2: boots, samples at the bearing, no errors
- [x] Doc: aurora paragraph, render row, files row
- [ ] Tom judges it live, in motion
