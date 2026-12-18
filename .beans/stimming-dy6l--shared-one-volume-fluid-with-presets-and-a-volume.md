---
# stimming-dy6l
title: 'Shared: one volume fluid with presets and a volume pass (merge fire.js and jet.ts)'
status: todo
type: task
tags:
    - triage
created_at: 2026-12-18T20:01:34Z
updated_at: 2026-12-18T20:01:34Z
parent: stimming-3s8z
---

The 3D volume fluid is copied and retuned across the project (survey, 2026-12-18).
- Shared, WebGPU: shared/fire.js and shared/jet.ts (a copy of fire.js). Users: fire, fxlab firebench and jetbench, cooling spike, jethover main and bench.
- Own WebGPU copies: catapult/gas.js, jethover/stages/1 and 4, spark/src/main.ts createK3, ink/src/main.ts, cauldron fire-solver.
- Own WebGL2 copies: steelworks/fume.js, forge/steam.js, volcano/plume.js, shiplaunch/mist.js, icebreach/plume.js; cloudbottle/fluid.js, starchart fluid; tablecloth fire.
Every host repeats: about 20 pasted uniforms (ramps, tint, buoyancy, dissipation as 1/life), a fixed-step accumulator, a half-size volume pass with blur and a depth stop, a quality-to-steps map, and Jet hover's dummy zero light.
Proposal: merge fire.js and jet.ts into one module with options; presets (fire, jet smoke, steam, ash, cold mist); runFixed(dt, step, cap); volumePass(renderer, scene, camera, { scale, blur, depth }); a quality map. Tom's yes first (shared change).
