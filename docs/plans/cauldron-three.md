# Soup cauldron on three.js: design

Status: approved by Tom, 2026-11-29 · Bean: `stimming-n4iu` (under the S-tier bean `stimming-vawa`)

## Why

The cauldron no longer loads on Windows (Tom, 2026-11-29).
Its scene is one ray march: every pixel runs one shader that holds all 55 ingredient kinds, the pot and the soup.
ANGLE on D3D11 must compile that shader before the first frame. In November, as five programs with about 30 kinds, two passes took 8 to 9 s to link (`docs/toys/cauldron.md`, "Windows compile"). At 55 kinds it does not finish.
Each new ingredient makes the wall higher, and the plan is 60 ingredients plus 15 trinkets.

Tom wants the toy scalable, modular and able to run on every platform, in three.js (2026-11-29).
He chose a full rebuild over a smaller lazy-compile fix, and real 3D models over porting the ray-marched shapes.

## Goals

1. Loads and runs on Windows (Edge and Chrome on D3D11), macOS, iOS and Android.
2. Adding an ingredient or a trinket costs nothing at load time and touches one module.
3. One module per ingredient: its model, material, cooking, behaviour and tray data.
4. The play stays the same: throw, float, bob, swirl, stir with the paddle, cook, break into pieces, tint the soup, drain, reset.
5. Every ingredient and the pot, soup and fire reach a look Tom signs off, one at a time.
6. Each new model matches its current approved look (Tom, 2026-11-29): it is judged against a still of today's model.

## Non-goals

- New ingredients or trinkets during the rebuild. They resume on the new base.
- New sounds. The sound code moves over as it is.
- A new bar, tray or shell. The shared Bar v3 ribbon tray stays.

## Anti-goals

- A plastic look: flat-shaded primitives, untextured spheres, a game-engine sheen. The approved bar is the current toy's lit, wet, warm look.
- A batch rebuild that lands all looks at once. Each look is its own change Tom judges (`docs/standards/process.md`, one visual change at a time).
- Wall-to-wall glow. Practical light from the fire, haze, real materials.

## Constraints

- three.js 0.186.1 WebGPU build, already on the cauldron's importmap; `WebGPURenderer` falls back to WebGL2 by itself. Node materials in TSL. No new library without Tom's yes.
- TypeScript in `cauldron/src/` (entry `main.ts`), bundled by `tools/build.mjs` like Railgun (`docs/standards/code.md`).
- Budget: S-tier, up to 10 MB (Tom, 2026-11-28).
- Sound muted by default; idle pages do no per-frame work; `prefers-reduced-motion` respected.
- Shared checkout: touch only cauldron files, its docs and beans.
- The current toy stays live until the new one passes.

## Approaches

| | How | Trades off |
|---|---|---|
| **A. three.js, models built in code** (picked) | Each ingredient is a module that builds its mesh from three.js geometry (lathe, tube, extrude, displaced spheres) with a TSL material. Cooking moves the mesh: morph targets or vertex displacement. | Most work: the soup and pot are rebuilt too. All in code, small, easy to tweak; odd kinds (antimatter, black hole) fit the same pattern. |
| B. three.js, ingredients as glTF files | Models made in Blender or taken from CC0 packs, loaded on first throw. | Richer detail; every download needs Tom's yes, files count against the budget, odd kinds still need code, tweaks are slower. |
| C. Hybrid | The pot and soup stay one ray-marched pass; ingredients become meshes drawn into it with depth. | Fastest Windows fix and keeps the approved soup; two systems side by side, less modular. |

Also weighed and set aside: a lazy-compile fix inside the current toy (only the kinds in the pot get compiled). It fixes Windows and keeps the looks, but Tom chose the full rebuild.

Tom picked a full three.js rebuild with remodelled ingredients. A over B is Claude's call: code-built models keep every ingredient a single small module and need no downloads. A single ingredient can still move to a glTF file later, with Tom's yes.

## What is decided

### Pages

- The new toy is the Fresh build at `cauldron/index.html`. The current file moves to `cauldron/legacy.html` as the Classic build when the new one goes live, as other toys do.
- Until then the new build grows at `cauldron/next.html` (`noindex`), which Tom opens to judge.

### Modules

```
cauldron/src/
  main.ts            boot, renderer, frame loop, wake and sleep
  scene/pot.ts       the iron pot, legs, rim; its material
  scene/soup.ts      the soup surface and body: tint, films, ripples, flow
  scene/fire.ts      the coals and flames (gpufire.js grows into this)
  scene/room.ts      floor, haze, key light, camera
  sim/fluid.ts       the 128 x 128 flow field (today on the CPU)
  sim/bodies.ts      float, bob, swirl, tilt, cook, break, melt
  sim/spoon.ts       the paddle and pointer
  things/<id>.ts     one per ingredient
  things/index.ts    the registry the tray and throw code read
  ui/tray.ts         PICKS and the bar wiring
  sound.ts           moved over as it is
```

One ingredient module exports:

```ts
export const corn: Thing = {
  id: 'corn', label: 'Corn cob', group: 'Solids',
  kind: { bound, float, lag, cook, tint, mass, into, n, sq, L, W },  // today's KINDS row
  build(): Object3D,                // the mesh, built on first throw
  cook(mesh, t): void,              // 0 to 1: shape and colour as it cooks
  act?(body, dt, rs): void,         // today's ACT entry
  pieces?: string,                  // what it breaks into
};
```

The registry imports modules lazily, so a kind's code and material load the first time one is thrown.

### Rendering

- `WebGPURenderer`; WebGL2 where WebGPU is missing. Each material compiles alone and when first used.
- The soup is a mesh with its own node material. Things under it are seen through it by a refraction pass of the opaque scene, the way three.js transmission works.
- Light: the fire as the key from below, a soft upper light, haze; shadows from the things on the soup.
- Tray portraits stay prebaked strips in `cauldron/previews/` (Claude's call): a bake page renders them from the new meshes, so opening the tray loads no modules. Until an ingredient is rebuilt, `next.html` shows its old strip.
- Every GPU system (fire, soup flow, ripples, dye) runs as render-target passes, not compute (Claude's call), so the WebGL2 fallback looks the same as WebGPU. The toy is then not a Compute toy, and the "no WebGPU goes to legacy" rule does not apply. The fire moves from `gpufire.js` and the Classic fire solver into one render-target solver.
- Bloom, grade and film output: local TSL ports in `cauldron/src/post/`, matched to `shared/glow.js`, `grade.js` and `output.js` (Claude's call). A shared TSL port is a later bean with Tom's yes.

### When the new build replaces Classic

Core first (Tom, 2026-11-29): the swap comes once `next.html` loads on Windows, has the core soup (tint, films, ripples, flow, drain and fill) and every ingredient and piece rebuilt. The other approved soup effects in `docs/toys/cauldron.md` (marbled dye, skin rafts and holes, fat beads, oil film, light patterns, boiling down, bursts and spatter stains, wall foam, steam threads, reflections) come back one at a time after the swap.

### Order of work

0. Reference stills: every kind and piece, raw and cooked, and the opening pot, from today's build, kept in `docs/qa/cauldron-three/` (`raw-1` to `raw-4`, `cooked-1` to `cooked-4`, `pot.jpg`).
1. Base: renderer, camera, room, pot, an empty soup and the fire on `next.html`; Windows check. Tom tests on his Windows machine (Claude's call); a pass is a first frame within 3 s on a cold cache, with no stall.
2. The soup: tint, films, ripples, flow, drain and fill.
3. Bodies, the paddle, throwing, the tray; one ingredient (the carrot) end to end.
4. Ingredients one at a time, in tray order; each gets Tom's verdict.
5. Pieces (coins, rings, bones and so on), one at a time.
6. Sound, reduced motion, Dev rows, docs; swap Fresh and Classic.
7. The other soup effects, one at a time.

## Left to the builder

- How each model is built (which geometry, how many segments) and how cooking moves it.
- Whether the fluid stays on the CPU or moves to a compute pass.
- The refraction and wet-film method on the soup, as long as it reads wet and warm.
- File names inside `src/`.
