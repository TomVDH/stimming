---
# stimming-n0wg
title: 'Camera card: Format and focal length (film gauge, sensor size)'
status: in-progress
type: task
priority: normal
tags:
    - strand:fx
    - lane:claude
    - score:12
created_at: 2026-12-08T06:40:30Z
updated_at: 2026-12-08T07:32:05Z
parent: stimming-h0i6
---

camera.setFocalLength(mm), camera.filmGauge (35, 16, 8 mm), camera.filmOffset. Real camera terms on a new WebGPU card.

- [ ] Card on its own canvas, the Film shutter scene
- [ ] Knobs: focal length, gauge, lens shift
- [ ] Tom looks


## 2026-12-08

Tom, 2026-12-08: "why not merge? can't we have a toggle between digital / analog -- optics are the same for either no??"; then "do it". Film shutter and the Lens and stock card become one Camera card. Built: Format picks Super 8, 16 mm, 35 mm or Phone, APS-C, Full frame (camera.filmGauge) and a lens with a 28 mm full-frame view; Focal length knob (camera.setFocalLength); the readout shows the view and its full-frame lens. Lens shift (filmOffset) not done.

- [ ] Tom looks
