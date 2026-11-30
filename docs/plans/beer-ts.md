# Beer pour in TypeScript and WebGPU: plan

Status: swapped 2026-11-30 (Tom: "this is now beta", "Swap and mark beta"); Windows check open · Bean: `stimming-gew1` (follows `stimming-d4j8`)

## Why

Tom, 2026-11-29: Beer pour must run on Windows and other platforms, and the port to TypeScript is good practice.
The risk on Windows is the shader compile. ANGLE on D3D11 hands each program to FXC, which unrolls loops and inlines calls.
Two beer programs hold nested loops with texture reads in them: the glass wall trace and the beer ray march.
The cauldron's scene shader took 94 s to link on D3D11 and then failed (`stimming-h4a1`). The beer must not reach that point.

## Goals

1. Today's look, kept: each part matches a reference still of today's `beer/index.html`, and Tom judges each one.
2. No program that a Windows compiler cannot link fast: each big shader is cut into smaller passes.
3. Strict TypeScript in `beer/src/`, bundled by `tools/build.mjs`; `npm run check` green.
4. `beer/index.html` stays as it is until Tom swaps it.

## Three.js version and backend

Tom, 2026-11-29: "Use WebGPU too". The beer follows the cauldron.

- three.js 0.186.1, `WebGPURenderer`, materials and passes in TSL.
- WebGPU by default; WebGL2 on Firefox-based browsers; `?gl` forces WebGL2, `?gpu` forces WebGPU (the cauldron's `backend.ts` rule).
- Every GPU pass is a render-target pass, not compute, so WebGL2 looks the same as WebGPU. The beer is then not a Compute toy, and the "no WebGPU goes to legacy" rule does not apply.
- The importmap is the 0.186.1 block, word for word from `galaxy/index.html`.
- Types: `@types/three` 0.170.0, as the cauldron uses today. No change to `package.json` or the build.

What this costs:

| | |
|---|---|
| Shaders | `WebGPURenderer` runs no GLSL `ShaderMaterial` and no `onBeforeCompile`. All twelve programs become TSL. |
| Glass | Three's physical glass becomes `MeshPhysicalNodeMaterial`. The wall trace, wet wall and prints move from injected GLSL to node inputs. |
| Shared GLSL | `shared/glassrain.js`, `wetglass.js`, `output.js`, `grade.js`, `flare.js` are GLSL. Local TSL ports in `beer/src/post/` and `beer/src/shaders/`, as the cauldron did. A shared TSL port is a later bean with Tom's yes. |
| Same frame | Not exact: TSL builds new code. Each part is judged against its reference still. |

## Module map

| Old | New in `beer/src/` |
|---|---|
| `index.html`: boot, `frame`, `wake`, `render`, `resize`, `slowStep` | `main.ts`, `view.ts` (renderer, camera, quality, sleep), `backend.ts` |
| `index.html`: `down`, `up`, `onGlass`, keys | `input.ts` |
| `index.html`: bar spec, `liquidTune`, `glassTune` | `ui/bar.ts`, `ui/dev.ts` |
| `info.js`, `sound.js`, `tray.js`, `tray.css` | `ui/info.ts`, `ui/sound.ts`, `ui/tray.ts` (the tray as it is today; Tom rejected its look, no new work) |
| `bake.js` | `dev/bake.ts`, loaded only under `?rec` |
| `catalogue.js` | Stays JS: `beer/data/gen_catalogue.py` writes it. The TypeScript imports it as it is. |
| `util.js`, `vessel.js`, `model.js` | `util.ts`, `sim/vessel.ts`, `sim/model.ts` |
| `index.html`: `fluidStep`, `settleLevels`, `syncFill`, `foamStep`, `sipStep`, `addLace` | `sim/pour.ts` |
| `index.html`: `updatePose`, `poseStep`, `swirlStep`, `bottleStep` | `sim/pose.ts` |
| `index.html`: cap, opener, `popCap`, `placeCap` | `sim/cap.ts` |
| `room.js`, `buildBarEnv`, `buildEnv`, `addLights`, `tableMaterial`, wood and studio loads | `scene/room.ts`, `scene/table.ts` |
| `glass.js`, glass geometry, `smoothOutline`, `liftOutline` | `scene/glass.ts`, `scene/decals.ts` |
| (new) | `scene/trace.ts`: the wall trace pass |
| `body.js`: beer, head, fizz | `scene/beer.ts`, `scene/head.ts`, `scene/fizz.ts` |
| `plume.js` | `scene/plume.ts` |
| `updateStream` | `scene/stream.ts` |
| bottle, `drawLabel`, `drawLogo`, `buildStand` | `scene/bottle.ts` |
| bloom, depth of field, blur, final | `post/` (TSL bloom, DOF, grade, output, flare) |
| `NOISE`, `ROOM`, `PROF` GLSL blocks | `shaders/` as TSL functions |

`tracer.html` is an old dev page: it stays as it is.
`model.test.mjs` runs the same cases on `model.js` and `src/sim/model.ts` until the swap (Node 26 runs `.ts` directly).

## The shader split

| Program | Today | In the port |
|---|---|---|
| Glass shell and foot (`traceWall`) | Up to 3 × (80 + 8) steps with profile reads, then 40 more, inside three's whole transmission shader | A **trace pass**: a small program draws the shell and foot into two float targets (exit point and air run; exit direction and glass length). The glass material reads one texel per pixel and has no loops |
| Beer (`BEER_FS`) | 2 × (36 + 8) march steps, room, noise, Beer-Lambert in one program | A **march pass** writes the exit point and path length; the **shade pass** does colour, haze, caustics and the room read |
| All programs | | The cauldron's FXC lessons: explicit-level texture reads in loops, loop bounds from a uniform so the compiler does not unroll, one return per function |
| Head, plume, wet glass, final | | Measured first; cut only if slow |

A `?compile` dev flag logs each program's build time, so Tom's Windows run gives the numbers.
Pass on Windows (the cauldron's bar): first frame under 3 s cold, no stall, on WebGPU and with `?gl`.

## Pages

- `beer/next.html` (`noindex`): today's page head and bar, the 0.186.1 importmap, `./dist/main.js`.
- At the swap, `next.html` becomes `index.html` and the old `.js` files go. If Tom calls the look the same, no `legacy.html`; otherwise today's page becomes `legacy.html` (code standard, Builds). The swap commit adds Beer to the 0.186.1 row in `docs/standards/code.md`. Tom decides the swap.
- Swapped 2026-11-30: `index.html` is the TypeScript build (Fresh); today's page is `legacy.html` (Classic, `noindex`). The old `.js` files stay: Classic runs on them, and the TypeScript build loads `catalogue.js`, `tray.js`, `sound.js` and `info.js`.

## Order of work

1. This plan; Tom says yes.
2. Reference: today's QA sheets (`docs/qa/beer/`, r68 to r86) and today's page live in a second pane tab, same size, same beer. New stills would need a capture sink, which is a server: none is started.
3. `next.html`, `tsconfig.json`, `backend.ts`, an empty room on `WebGPURenderer`. Tom restarts `npm run dev` once: the dev server finds TypeScript toys only at start. Tom checks it loads on Windows. Done 2026-11-29: the room, its blur and the grade; no bloom yet.
4. Pure modules: util, vessel, model (test on both), the glass outlines; then info and sound. No look. Done 2026-11-29: util, vessel, model, outlines.
5. One look at a time, each against its still, each with Tom's verdict: room and lamp; table (ported 2026-11-29: oak PBR, lamp falloff, foot shade, bar edge, depth of field; Tom: yes); bottle and labels (ported 2026-11-29: brown glass lit from behind, the beer inside, the five labels, the painted cap, at rest only; Tom: yes); glass with the trace pass (ported 2026-11-29: shell, foot and far wall on a subclass of three's physical lighting model; the trace pass writes front and back faces to two float targets; Tom: yes); prints and lacing (ported 2026-11-29: ink, full-colour and metal prints, the gold or silver rim band, the lacing rings; Tom: yes); wet glass (ported 2026-11-29: the pane in its own pass, two float targets per face; the glass reads the drops' bend, the fog's roughness and the thick-lens drops; checked by hand; Tom: yes); beer with the march pass (ported 2026-11-29: the march pass writes exit point, path and exit ray to two float targets; the beer's shader colours from one texel; at a hand-set level until the pour is ported; Tom: yes); head (ported 2026-11-29: shape, bubble faces, K3 lamp light through the foam, the foot hanging into the beer; fixed 2026-11-29: a TSL branch owned shared values; the middle layer now reads 0.77, 0.73, 0.57 against today's 0.87, 0.81, 0.67 at the same pose; Tom: yes); fizz (ported 2026-11-29: all five kinds as instanced sprites, the stencil that keeps them inside the glass; trains only until the pour and plume are ported; Tom: yes); stream and plume (ported 2026-11-29: the plume's seven solver passes and its card in TSL, the etched column at rest; the stream tube on three's physical transmission; the jet comes with the pour; Tom: yes); post (bloom ported 2026-11-29: three's BloomNode, the same Unreal bloom, input capped at 3).
6. Play: pour, swirl, sip, tap, cap game, bar, Dev rows, info. Ported 2026-11-29: pour, cap game, sip, swirl, tap, keys, bar actions, sound (today's `sound.js` as it is). Ported 2026-11-30: info, Dev rows, the Kwak stand, the frame recorder, the slow-frame step. `info.js` and `sound.js` stay JS bridges for now.
7. `?compile` numbers; Tom checks on Windows, WebGPU and `?gl`.
8. QA: console, 1280, 375 × 812, 812 × 375, reduced motion, hidden tab, idle sleep. Then Tom's call on the swap.

## While the port runs

The glass session may still edit `beer/*.js` and `index.html`. Each ported module records the commit it came from (the first ones: `c1e9e727`). Until a module is ported, the TypeScript imports the old JS file (`catalogue.js`, `tray.js`). Before the swap, a diff of each old file since that commit is carried into `src/`.
