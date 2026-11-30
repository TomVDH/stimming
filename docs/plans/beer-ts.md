# Beer pour in TypeScript: plan

Status: active · Bean: `stimming-gew1` (follows `stimming-d4j8`)

## Why

Tom, 2026-11-29: Beer pour must run on Windows and other platforms, and the port to TypeScript is good practice.
The risk on Windows is the shader compile. ANGLE on D3D11 hands each program to FXC, which unrolls loops and inlines calls.
Two beer programs hold nested loops with texture reads in them: the glass wall trace and the beer ray march.
The cauldron's scene shader took 94 s to link on D3D11 and then failed (`stimming-h4a1`). The beer must not reach that point.

## Goals

1. The same picture as today's `beer/index.html`, on WebGL2.
2. No program that FXC cannot link fast: each big shader is cut into smaller passes.
3. Strict TypeScript in `beer/src/`, bundled by `tools/build.mjs`; `npm run check` green.
4. `beer/index.html` stays as it is until Tom swaps it.

## Three.js version and backend

**Stay on three.js 0.170 and `WebGLRenderer` (WebGL2).** No WebGPU, so no `?gl` and `?gpu`.

| | Cauldron | Beer |
|---|---|---|
| Kind of work | A full rebuild, Tom's choice | A port: same look |
| Its shaders | One ray march, rewritten as meshes and TSL | Twelve GLSL programs plus code injected into three's physical glass |
| On `WebGPURenderer` | Rewritten anyway | `ShaderMaterial` GLSL and `onBeforeCompile` do not run. Every shader and the transmission glass become TSL: a rebuild |
| Code standard | Compute type (0.186.1, WebGPU) | Scene type: three.js 0.170, WebGL |

A WebGPU move would rebuild the glass Tom tuned on 2026-11-29 by eye, which breaks Goal 1.
The Windows fix is the shader split, and it works the same on WebGL2.
If Tom wants WebGPU later, it is its own bean after the swap.
Types come from `@types/three` 0.170.0, which `package.json` already has. No change to `package.json` or the build.

## Module map

Old file → new module. Shader strings stay TypeScript template strings: they take constants such as `LAMP_POS`.

| Old | New in `beer/src/` |
|---|---|
| `index.html`: boot, `frame`, `wake`, `render`, `resize`, `slowStep` | `main.ts`, `view.ts` (renderer, camera, quality, sleep) |
| `index.html`: `down`, `up`, `onGlass`, keys | `input.ts` |
| `index.html`: bar spec, `liquidTune`, `glassTune` | `ui/bar.ts`, `ui/dev.ts` |
| `info.js`, `sound.js`, `tray.js`, `tray.css` | `ui/info.ts`, `ui/sound.ts`, `ui/tray.ts` (the tray as it is today; Tom rejected its look, no new work) |
| `bake.js` | `dev/bake.ts`, loaded only under `?rec` |
| `catalogue.js` | `data/catalogue.ts` with a `Beer` type |
| `util.js`, `vessel.js`, `model.js` | `util.ts`, `sim/vessel.ts`, `sim/model.ts` |
| `index.html`: `fluidStep`, `settleLevels`, `syncFill`, `foamStep`, `sipStep`, `addLace` | `sim/pour.ts` |
| `index.html`: `updatePose`, `poseStep`, `swirlStep`, `bottleStep` | `sim/pose.ts` |
| `index.html`: cap, opener, `popCap`, `placeCap` | `sim/cap.ts` |
| `room.js`, `buildBarEnv`, `buildEnv`, `addLights`, `tableMaterial`, wood and studio loads | `scene/room.ts`, `scene/table.ts`, `shaders/room.ts` |
| `glass.js`, glass geometry, `smoothOutline`, `liftOutline` | `scene/glass.ts`, `shaders/glass.ts` |
| (new) | `scene/trace.ts`: the wall trace pass |
| `body.js`, body and fizz geometry | `scene/body.ts`, `shaders/body.ts` |
| `plume.js` | `scene/plume.ts` |
| `updateStream` | `scene/stream.ts` |
| bottle, `drawLabel`, `drawLogo`, `buildStand` | `scene/bottle.ts` |
| composer, bloom, DOF, blur, final | `scene/post.ts` |

`tracer.html` is an old dev page: it stays as it is.
`model.test.mjs` runs the same cases on `model.js` and `src/sim/model.ts` until the swap (Node 26 runs `.ts` directly).

## The shader split

Each step is exact or within the same-frame rule (1/255 on a few pixels).

| Program | Today | Change |
|---|---|---|
| Glass shell and foot (`traceWall` in three's physical material) | Up to 3 × (80 + 8) steps with profile reads, then 40 more, inside three's whole transmission shader | A **trace pass**: a small program draws the shell and foot into two float targets (exit point and air run; exit direction and glass length). The physical material reads one texel per pixel and has no loops left |
| Beer (`BEER_FS`) | 2 × (36 + 8) march steps, room, noise, Beer-Lambert in one program | A **march pass** writes the exit point and path length; the **shade pass** does colour, haze, caustics and the room read |
| All programs | | The cauldron's exact FXC fixes: `textureLod` in loops, loop bounds from a uniform so FXC does not unroll, one return per function |
| `GLASS_FS`, `FOAM_FS`, `FINAL_FS`, `PLUME_FS` | | Measured first; cut only if slow |

A `?compile` dev flag logs each program's link time (with `KHR_parallel_shader_compile`), so Tom's Windows run gives the numbers.
Pass on Windows: every program links in under 2 s, first frame under 3 s cold, no stall (the cauldron's bar).

## Pages

- `beer/next.html` (`noindex`): today's page head and bar, the importmap word for word from `docs/standards/code.md`, `./dist/main.js`.
- At the swap, `next.html` becomes `index.html` and the old `.js` files go. With the same look, no `legacy.html` (code standard, Builds). Tom decides the swap.

## Order of work

1. This plan; Tom says yes.
2. `next.html`, `tsconfig.json`, a stub `main.ts` that builds. Tom restarts `npm run dev` once: the dev server finds TypeScript toys only at start.
3. Pure modules: util, vessel, model (test on both), catalogue, info, sound.
4. The scene, one module at a time, each compared with `index.html` in the pane at the same beer and state: empty, mid pour, full head, after a sip.
5. The trace pass, then the march pass. Same frame each.
6. `?compile` numbers; Tom checks on Windows.
7. QA: console, 1280, 375 × 812, 812 × 375, reduced motion, hidden tab, idle sleep. Then Tom's look and his call on the swap.

## While the port runs

The glass session may still edit `beer/*.js` and `index.html`. Each ported module records the commit it came from. Before the swap, a diff of each old file since that commit is carried into `src/`.
