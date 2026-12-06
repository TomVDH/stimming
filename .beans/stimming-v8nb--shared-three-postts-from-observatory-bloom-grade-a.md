---
# stimming-v8nb
title: 'Shared: three-post.ts from Observatory bloom, grade and depth of field'
status: in-progress
type: task
priority: high
created_at: 2026-12-06T22:35:34Z
updated_at: 2026-12-06T22:40:36Z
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
- [ ] FX lab card: ask Tom
