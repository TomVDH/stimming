---
# stimming-zcmu
title: 'Car wash: shadows and PBR on the models outside'
status: completed
type: task
priority: normal
tags:
    - toy:carwash
created_at: 2026-11-23T08:54:07Z
updated_at: 2026-12-14T20:07:37Z
parent: stimming-auj3
---


Tom, 2026-11-23: redo all models in the intro screen, shadier, better PBR.

- [x] One shade per pass: models leave a surface, the pass lights it
- [x] Cast shadows from the sodium lamp, the canopy bulbs and the neon
- [x] GGX specular and Fresnel; materials per model; bump on the render
- [x] FXC under 10 s per pass, no NaN, D3D11 run clean
- [x] Toy doc updated
- [ ] Tom checks it live
