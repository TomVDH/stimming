# `screenlight-tsl.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Await `ready()` before the first frame (Windows loads, `docs/standards/code.md`).
- Screen light on WebGPURenderer (Tom, 2026-12-14: yes): bounce light, contact shade and reflections from the frame, on three 0.186.1's own `SSGINode`, `GTAONode`, `SSRNode`, `TRAANode`, `DenoiseNode`, `TemporalReprojectNode` and `RecurrentDenoiseNode` (MIT).
- No code from the ben3d.ca post or its fork.
- `makeScreenLight(TSL, GPU, renderer, scene, camera, { ssgi, ao, ssr, traa, denoise, temporalReproject, recurrentDenoise })` gives `{ pipe, depth, unshaded, set(models, gi, ssr), ready(), render(), dispose() }`; the toy passes the node factories.
- GI model: SSGI (bounce and shade), GTAO (shade on indirect light only, from a pre-pass) or Off.
- `unshaded` (GTAO only, else null): the shade's shader words with no shade in them, for another camera on the same scene, such as the Reflection probe.
- The filtered shade is a picture that every material reads. Its shader is built once; three.js alone builds it again for each material.
- The pre-pass keeps a context and lights of its own, so each of its shaders is built once. A material with its own `lightsNode` brings those lights into the pre-pass: give that node a `hasLights` that reads `renderer.lighting.enabled`, as `eastvan/alley.js` does.
- Shade on and Bounce on switch each term apart (Tom, 2026-12-14).
- SSR model: Mirror (one ray, blur by roughness; weighted by metalness, so stone shows none; its strength falls with distance to Reach) or Stochastic (GGX rays; dielectrics reflect too).
- Denoise 1 is spatial (DenoiseNode: 16 taps that stop at depth, normal and light edges); Denoise 2 is temporal (TemporalReprojectNode history into RecurrentDenoiseNode), for SSGI and SSR only, as GTAO has no velocity before the scene pass.
- The filter runs first; then TRAA smooths GTAO, SSGI and Stochastic (Tom, 2026-12-14: "find a cheap denoiser").
- A model change rebuilds the graph.
- Knobs: `GI_FX` and `SSR_FX`.
- Runs on WebGPU and on the WebGL2 backend (`backend.ts`).
- Its `shaderbench/` cards are Screen GI and Screen reflections.
- Bean `stimming-jdd7`.
- The fronts are in `screenlight-fx.ts`: `GI_FX` and `SSR_FX` for a toy, `SCREENLIGHT_FX` (both) for the Screen-space GI and reflections card.
- SSGI with Mirror needs `maxColorAttachmentBytesPerSample` 40 on WebGPU.
