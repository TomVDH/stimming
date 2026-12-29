---
# stimming-qciz
title: 'Transit hub: rain, wet streets'
status: in-progress
type: feature
priority: normal
tags:
    - toy:transit
created_at: 2026-12-25T02:39:12Z
updated_at: 2026-12-25T08:48:57Z
parent: stimming-vr8w
---

Tom, 2026-12-24: "lets do ToD and perhaps weather", then "Rain, wet streets".

- [x] Weather in Settings: dry, light rain, rain, storm; on makeConditions()
- [x] Falling rain on shared/precipfield.js, lit by the lamps, none under a roof
- [x] Wet ground: darker, smoother, puddles with rings (new part shared/wetground.ts)
- [x] The wet street mirrors the vehicles and the lamps
- [x] Cost, tests, docs
- [x] A Shader bench card for the wet ground: a street at night, `shaderbench/?m=wetground`
- [ ] The WebGPU half
- [ ] A lamp's streak in the mirror shows small lumps: 11 samples are few for a bright lamp
- [ ] Tom's look

- [ ] On Tom's word: read `wet` from the shared Weather driver (stimming-i5ra) in place of the toy's own `wet`, `most()`, WETS and DRIES. Keep the snap for reduced motion, and step the wetness with the clock
