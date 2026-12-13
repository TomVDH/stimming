---
# stimming-5e4p
title: 'Shared: Frietkot figures as a shared module (shared/figures)'
status: completed
type: feature
priority: normal
created_at: 2026-12-13T20:14:39Z
updated_at: 2026-12-13T20:27:22Z
---

Tom, 2026-12-13: "perhaps the figures can be their own shared module".

Today Frietkot's figure SDF lives in frietkot/figures.js (FIG_GLSL). Train Ride and Border Run import it from there twice: station/shed.ts and station/people.ts, each with its own card material and lighting.

Proposal:
- Move FIG_GLSL to shared/figures.ts (TypeScript, per the shared FX rule) with one card material: upright cards, builds, poses, a rim and fill that read for day and night.
- Frietkot, Train Ride and Border Run import it from shared/.
- Needs Tom's yes before any shared/ edit (hard rule 3). Frietkot's own session owns frietkot/.

- [x] Tom's yes (2026-12-13: "Yes, shared module")
- [x] shared/figures.ts with FIG_GLSL and a card material
- [x] Frietkot, Train Ride shed and platforms adopt it

## Summary of Changes

- shared/figures.ts holds FIG_GLSL (moved unchanged from frietkot/figures.js), figureCards(THREE, spots), FIG_CARD_VS and FIG_INK (ink with a rim that fades by day), WAIT_BUILDS, WAIT_POSES.
- frietkot/figures.js re-exports FIG_GLSL from shared, so Frietkot and its sheet run unchanged.
- Train Ride's shed and platform people use the shared cards and ink; Border Run shares that code.
- Build wiring: tools/build.mjs, shared/tsconfig.json, root tsconfig exclude, .gitignore. Docs: shared/AGENTS.md, docs/plans/modularize.md, trainride/src/README.md.
- Checked in headless Edge: Train Ride at Thalwil matches before; Frietkot loads with no errors. Border Run is not checked: headless Edge loses its GPU process on Border Run.
- shiplaunch keeps its own copy of the figures.
