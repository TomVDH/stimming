# Salmon run (`salmonrun/`)

| | |
|---|---|
| Dutch | Zalmtrek /ˈzɑlmˌtrɛk/ |
| Motto | None |
| Shelf | Lab, tag "Stimming Lab" |
| Stage | None |
| Series | Vistas |
| Accent | `oklch(0.58 0.16 28)` |
| Sound | No |
| Legacy build | No |
| Signed off | No |

Bean: `stimming-re1y`.

## Idea

A coastal rainforest creek in British Columbia, seen from the bank, from above.
Dark tannin water runs over gravel, boulders and two log steps.
Chum and pink salmon hold and push upstream. A bear walks in, rarely.
The light moves through the day; mist and rain come and go.
A 2D shallow-water solve, as in a river model, drives the water and the fish.

## Rules

- Tom's choices, 2026-11-29: scenic river, bank view, mostly watched, a real flow solve, statement piece.
- The model views (mesh, depth, speed, Froude, tracers) show only under `?dev`.
- Each stage is one visual change. Tom judges each one live, in motion.
- No sound layer until Tom names one.

## Direction

| Stage | Holds | State |
|---|---|---|
| 1 | Scaffold, bed, flow solve, Dev model views, camera rows | Built |
| 2 | Water look: tannin depth, surface, foam, reflection | Built; awaits Tom's look |
| 3 | Fish: the school and its behaviour | |
| 4 | Bank and forest | |
| 5 | Day and weather; rain raises the flow | |
| 6 | Bear | |
| 7 | Access fields, reduced motion, size check | |

## Controls

| Slot | Holds |
|---|---|
| Top left (choice) | None |
| Bottom left (actions) | None |
| Bottom right (slider) | None |
| Key strip | None |
| Settings | None |
| Dev (`?dev`) | Model: View (Scene, Depth, Speed, Froude), Mesh, Tracers, Discharge. Camera: eye and look xyz, lens, Copy. |

| Gesture | Does |
|---|---|
| Click or tap | Lifts the water 5 cm at that point; a ripple runs out |
| Drag | Nothing |
| Keys | Any key wakes the page |
| Wheel, pinch, tilt | Nothing |

## Renderer and libraries

| | |
|---|---|
| Stack type | Scene |
| Tier | three.js |
| Libraries | three, simplex-noise |
| Importmap | Word for word |

TypeScript: `src/` builds to `dist/main.js` (`tools/build.mjs`). The load order runs `setup`, `sim/solve`, `world/ground`, `water/surface`, `view/tracers`, `view/camera`, `loop`, `input`, `main`.

## Shared modules

| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `pageReady`, `stage`, `buildSteps`, `idle`, `onQuality`, `pixelRatio`, `reduced`, `whenVisible` |
| `shared/intro.js` | `intro` |

## Files

| File | Role |
|---|---|
| `index.html` | The page |
| `src/setup.ts` | Bar spec, renderer, scene, camera, fail line, the first camera `CAM` |
| `src/sim/bed.ts` | The grid and the procedural bed: meanders, pools, riffles, log steps, boulders |
| `src/sim/solve.ts` | The solve's targets and passes, inflow, touch, readback to the CPU |
| `src/sim/*.glsl` | The two solver passes and their shared header |
| `src/world/ground.ts` | Lights, fog, the bed mesh, world and cell mapping |
| `src/water/surface.*` | The water mesh and the two-pass draw; its vertices read the solve; the Dev model views |
| `src/view/tracers.ts` | Dev tracers that ride the solved flow |
| `src/view/camera.ts` | Camera from `CAM`, the Dev camera rows' handlers |
| `src/loop.ts`, `src/input.ts`, `src/main.ts` | Frame loop and sleep, touch, resize and spin-up |

## Flow solve

| | |
|---|---|
| Grid | 192 x 384 cells of 12.5 cm: a reach 24 m wide and 48 m long |
| State | Half or full float target: depth, face velocity x, face velocity y, foam |
| Scheme | Staggered grid. Pass 1: semi-Lagrangian advection of face velocities, surface-slope gravity, implicit Manning friction (n = 0.04), a velocity cap. Pass 2: upwind depth update, inflow, touch. |
| Step | 8 ms; up to 6 steps a frame |
| Edges | Sides and upstream edge are walls. Inflow enters the wet cells of the first six rows. The downstream edge lets water leave at critical speed. |
| Wet and dry | A cell under 2 mm is dry; a dry cell above the wet surface acts as a wall |
| Foam | Carried by the cell-centre flow. Made where the Froude number passes 0.75 and where the surface falls. Lasts about 5 s. |
| Spin-up | 3600 steps before the first frame, in four idle chunks |
| CPU copy | `readRenderTargetPixelsAsync`; cell-centre depth and velocity in `field` |

Checks on 2026-11-29, at 2 m³/s: stored volume steady at 108.6 m³; no NaN; wetted width 5 to 10 m; side edges dry; mean downstream speed 0.7 m/s; peak 3.1 m/s at the log steps.

## Render pipeline

| Pass | Target | Does |
|---|---|---|
| Solve | Two float targets, 192 x 384 | Pass 1 velocities, pass 2 depth and foam |
| Under | Half-float target with a depth texture | The bed and banks without water or tracers |
| Scene | Canvas | The bed and banks, then the water |

The water shader (`surface.frag.glsl`) pastes `WATER` from `shared/water.js` and uses `wtChopN`, `wtNoised`, `wtFoot`, `wtFresnel` and `wtGlint`.

| Part | How |
|---|---|
| Absorption | The ray's path to the bed from the depth texture; tannin absorbs per metre (1.9, 3.8, 6.8) in red, green, blue |
| Refraction | The bed read at a screen offset from the surface normal; a ray that lands above the water keeps the straight one |
| Ripples | Two layers of chop carried by the solved velocity, reset 0.3 s apart; faster water is rougher |
| Mirror | Dark forest at the horizon, overcast sky above; a soft sun glint |
| Foam | Lace noise carried by the flow, cut by the solve's foam cover |
| Shore | The last 2.5 cm of water fade into the wet bed |

## Quality and performance

| | |
|---|---|
| Frame states | Lively 3 s after input at full rate; drifting at 30 fps; asleep 60 s after input, eased over 2 s; hidden stops at once |
| Reduced motion | The flow runs only for 3 s after input |
| Pixel ratio | `pixelRatio()` and `onQuality` |
| Not done | The grid rung from `shared/detail.js`; the frame rate on a visible pane and on a phone |

## Known gaps

- No menu icon yet, so `shared/favicons/salmonrun.png` is missing and the page logs one 404.
- The portrait camera frames the creek too low; the look stages set a camera per aspect.
