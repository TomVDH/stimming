---
# stimming-v8nb
title: 'Shared: three-post.ts from Observatory bloom, grade and depth of field'
status: completed
type: task
priority: high
tags:
    - toy:observatory
created_at: 2026-12-06T22:35:34Z
updated_at: 2026-12-14T20:13:43Z
parent: stimming-3s8z
---


Tom, 2026-12-06: "Observatory post first" (docs/plans/ts-shared-fx.md, Track A item 1).

Lift Observatory's post passes into one strict TypeScript module, shared/three-post.ts. Three.js classes pass in, as in shared/volnoise.ts. Observatory is the reference toy and must keep the same frame. Railgun keeps its twin until its own chat adopts the module.

- [x] shared/three-post.ts: bloomPass (soft knee, round layers, bicubic, lens dirt, halation), lensDirt, filmGrade, dofPass
- [x] Build wiring: tools/build.mjs, shared/tsconfig.json, tsconfig.json, .gitignore
- [x] Observatory reads it; post/bloom.ts, grade.ts and dof.ts go
- [x] npm run build and npm run check pass (26 projects, 0 errors)
- [x] Same frame: the 4 post shaders hash the same before and after (composite, high pass, grade, depth of field); every earlier shader present; clean console; the cut view runs
- [x] Docs: shared/AGENTS.md, observatory/src/README.md, ts-shared-fx.md
- [x] FX lab card: Three post (Tom, 2026-12-06: "Yes, build the card")

## Summary of Changes

shared/three-post.ts holds bloomPass, lensDirt, filmGrade and dofPass, lifted from Observatory with the same shader text. Observatory reads it; its post/bloom.ts, grade.ts and dof.ts are gone. FX lab has a Three post card: a night yard with sodium lamps, far city lights and a moon, on its own three.js 0.170 canvas (fxlab/postbench.js), drawn on change only.
