---
# stimming-62l2
title: 'Fire: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:fire
created_at: 2026-12-07T21:54:43Z
updated_at: 2026-12-14T20:09:58Z
parent: stimming-3s8z
---


Tom (2026-12-07): "keep passing typescript port chats to kimi pls".

- [x] Main inline module in fire/index.html to fire/src/main.ts; short intro script stays inline; index.html loads ./dist/main.js
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in fire
- [x] Frame check in the in-app pane (2026-12-09: clean console, canvas renders)

## Report

- `inlinecmp.mjs fire`: `SAME 1200 lines`.
- `npx tsc -p fire/tsconfig.json --noEmit`: exit 0, 0 errors.
- Line 49: `as HTMLElement` for the page-owned Fire panel.
- Line 53: `as AudioKit` for initialized audio output and noise at the audio boundary.
- Line 187: four `as BaseId` casts for stored base and legacy fuel settings.
- Line 188: four `as SaltId` casts for stored salt and legacy fuel settings.
- Line 190: two `as Motion` casts for the stored motion setting.
- Line 232: `as SaltId` for the shell salt choice.
- Line 237: `as BaseId` for the shell base choice.
- Line 239: `as Motion` for the shell motion choice.
- Line 244: `as (v: string) => void` for the shell quality callback contract.
- Line 273: `as HTMLElement` for the page-owned failure line.
- Line 298: `as Libs` for the mapped dynamic import tuple.
- Line 305: `as typeof TSL & ...` for three 0.186 `instancedArray`.
- Line 311: `as { isWebGPUBackend?: boolean }` for the WebGPU backend flag.
- Line 318: `as { transmitted?: boolean }` for the three 0.186 shadow flag.
- Line 323: `as Colour` for the OKLCH RGB tuple.
- Line 344: `as FireUniforms & typeof fire.u` for shared Fire TSL uniforms.
- Line 426: `as NodeMaterial` for the floor emissive node.
- Line 434: `as NodeMaterial` for the shell emissive node.
- Line 435: `as NodeMaterial` for the core emissive node.
- Line 450: `as` a volume-material `Fn` overload for the no-argument call.
- Line 517: `as Three.PointLight & ...` for the point light colour node.
- Line 555: `as typeof Three & ...` for three 0.186 `RenderPipeline`.
- Line 556: `as ScenePass` for pass layers, resolution and compilation.
- Line 557: `as ScenePass` for pass layers, resolution and compilation.
- Line 608: `as` a compute `Fn` overload for the void kernel callback.
- Line 644: `as Three.Sprite & ...` for the instanced sprite count.
- Line 679: `as NodeMaterial` for the plate glow emissive node.
- Line 686: `as CanvasRenderingContext2D` for the created word canvas.
- Line 715: `as Three.Mesh` for plate children created by `add`.
- Line 929: `as Animation` for the renderer private animation clock.
- Line 1140: `as Animation` for the renderer private animation loop.
- Line 1205: `grains.pop()!` because the `while (grains.length)` guard proves a grain exists.
- Line 1254: `as Element` for the keyboard event target.
- `let x!: T`: none.
- Added guards: none.

## Summary of Changes

Closed after the cheap QA sweep: npm run build passed, the in-app pane loaded the toy with a clean console and a rendered canvas.
