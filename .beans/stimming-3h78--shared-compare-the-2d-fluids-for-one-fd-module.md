---
# stimming-3h78
title: 'Shared: compare the 2D fluids for one fd module'
status: in-progress
type: spike
priority: normal
created_at: 2026-12-07T00:06:56Z
updated_at: 2026-12-07T00:13:17Z
parent: stimming-3s8z
---

Tom, 2026-12-06: read-only compare for Gemini (crew tmux, pane gemini). Track A item 3 of docs/plans/ts-shared-fx.md; Phase 4 of docs/plans/shared-modules.md.

- [x] Compare flarestack/src/sea/foamfluid.ts and the K5 fluid in oilslick/src/main.ts (main shelf; Salmon run is Lab, out: Tom, 2026-12-06)
- [x] List the other main shelf and Slate toys with a 2D grid fluid
- [x] Write docs/plans/fluid2d.md: differences, a module API, the same-frame proof per toy
- [ ] Review the Kimi diffs when Claude asks

## Report

- Wrote `docs/plans/fluid2d.md` (status: draft, waits for Tom; bean: stimming-3h78).
- Compared `flarestack/src/sea/foamfluid.ts` and the K5 fluid in `oilslick/src/main.ts` pass by pass: zero passes match word for word; divergence, pressure, and gradient are near copies; advect, curl, vorticity, splat, and dissipation differ.
- Found 7 other main-shelf and Slate 2D grid fluid candidates: `marble/index.html`, `windtunnel/index.html`, `schlieren/index.html`, `launch/index.html`, `beer/src/scene/plume.ts`, `cauldron/src/sim/fluid.ts`, and `jethover/heat2d.js`.
- Proposed strict TypeScript API for `shared/fluid2d.ts` (`fd` GLSL prefix, pure GLSL kernels, raw WebGL2 runner on `shared/gl.js`, three.js runner with classes passed in) and recommended `oilslick/src/main.ts` as first adopter before `flarestack/src/sea/foamfluid.ts`.
- Documented deterministic same-frame proofs (self-determinism check, RGBA8 canvas + FBO readback hashes) and half-float / WebGL2 vs three.js risks.
