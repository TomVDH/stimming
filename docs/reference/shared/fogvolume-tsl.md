# `fogvolume-tsl.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Rushing fog on WebGPURenderer (Tom, 2026-12-19: yes; bean `stimming-444t`): the TSL twin of `RUSH_FOG`, with the same uniforms, Dev rows (`rushfog`) and presets.
- Extensions of the twin alone, off by default: `part`, `body` and `low` (Dev rows `rushbody`, defaults `BODY`) part the fog into drifts and keep it low; `swell`, `swellSize`, `lift` and `aloft` move its top and need a `low` above 0 (`stimming-kn1b`); `path(p)` in the host bends the air round a house, and `flow` then has no effect; `seen(u, dist)` on the pass gives the share of a thing's light that the fog lets through, for flakes drawn over it.
- `makeRushFogTSL(TSL, { flow, noise, gust, light, open })` gives the parts: `dens`, `march`, `gustAt`, `set(v)`.
- `makeRushFog(TSL, GPU, renderer, scene, camera, { light, open, scale, bake })` is the pass: its own depth, a half-size march with a short history, and an edge-aware blend.
- It follows a camera that moves: the depth draws each frame then, and every 12th frame for a still one; put `over(node)` in the pipeline, and call `flow()`, `move()`, `gusts()` and `render(dt)` each frame.
- `open(p)` keeps fog out of a house.
- `rushPhase(TSL, c, g)` throws a light's fog forward.
- The camera stands still between size changes.
- Against the GLSL on the same scene: half of the blocks within 0.2 of 255.
- In a host's `light()`, make a value that both calls share a var or a uniform: TSL sets it only in the first branch that reads it.
- Dépanneur is the first user.
- Its card is Fog.
- `tests/fogvolume-tsl.test.mjs`.
