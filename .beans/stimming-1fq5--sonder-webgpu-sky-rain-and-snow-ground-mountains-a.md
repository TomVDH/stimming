---
# stimming-1fq5
title: 'Sonder WebGPU: sky, rain and snow, ground, mountains and inlet as TSL modules'
status: completed
type: task
priority: normal
tags:
    - toy:sonder
created_at: 2026-12-18T21:55:16Z
updated_at: 2026-12-19T09:41:18Z
parent: stimming-46nv
---


Slice C of docs/plans/sonder-webgpu.md. Sonnet.
- [x] sonder/gpu/sky.js
- [ ] sonder/gpu/precip.js
- [x] sonder/gpu/shore.js (ground, North Shore, inlet)
- [x] A lab page shows each

## Summary of Changes

sonder/gpu/sky.js, shore.js, precip.js and lab-env.html with lab-env.js. Mean difference from the WebGL twin: sky 0.03 to 0.3 of 255 (star twinkle), shore under 0.01, rain and snow 0. Checked on WebGPU and ?gl. Wiring notes are in the commit messages and the lead chat report.
