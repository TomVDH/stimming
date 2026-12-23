---
# stimming-y6mo
title: 'Volume kit: one 3D grid fluid, copied in 15 toys'
status: draft
type: feature
created_at: 2026-11-29T19:04:36Z
updated_at: 2026-12-05T20:15:00Z
parent: stimming-3s8z
---

15 toys define the same 3D grid fluid on a texture atlas: tuv() (atlas address), S() (trilinear tap), Pr() (pressure tap) and lightT() (light march). Found by the 2026-11-29 GLSL name scan (docs/inventory-stack.md, Gaps).

Plan: docs/plans/shared-modules.md (Phase 4).

Files: beer/body.js, cloudbottle/fluid.js, cloudbottle/scene.js, forge/steam.js, icebreach/plume.js, lavacoast/shaders.js, pickle/steam.js, shiplaunch/mist.js, starchart/fluid.js, starchart/render.js, steelworks/fume.js, supercon/vapour.js, tablecloth/fire.js, volcano/plume.js, wheat/shaders.js, whiteout/shaders.js, wreckingball/dust.js.

Overlaps the fluid.js gap (cloudbottle/fluid.js is its seed) and fire.js (three.js WebGPU).

- [x] Diff the copies: which are the same maths, which drifted
- [ ] Pick the reference copy
- [ ] Propose shared/volume.js (or fold into fluid.js): API, and an FX lab One module card
- [ ] Tom's yes before any shared/ file
- [ ] Adopt one toy at a time, each in its own chat, with a same-frame check

## Report, 2026-12-23

Report: https://claude.ai/artifact/9YCozQomoAJeMFCBfKigAk (volume fluid section). 8 toys carry a full WebGL2 solver, not 15. Suggested reference: `steelworks/fume.js`. `spark`, `ink` and `cauldron` solvers were not diffed.
