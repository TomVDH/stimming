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

Beans: `stimming-re1y` (the toy), `stimming-3ueq` (the still weir view).

## Idea

One still view of a weir on a coastal rainforest creek in British Columbia: a log across the creek, side-on from its near bank.
Dark tannin water backs up behind the log, pours over it, and breaks white in the pool below.
Chum and pink salmon hold below the pour and leap it now and then.
A 2D shallow-water solve, as in a river model, drives the water and the fish.

> [!note] A still weir, not a game
> Tom, 2026-11-29: "Rather than a interactive thing -- we're instead transforming to a static POV on a weir and we'll up the fidelity -- strip out everything other than the graphics to this thing". His answers: keep the salmon; side-on along the log; fall flow 2.4 m³/s; delete the game code. The stream keeper's year (seasons, pieces, tally, field-guide cards, bear, camera director) is gone; git history keeps it. The trees and ferns went the same day ("take off decor -- lets just keep the creek").

## Rules

- Tom's choices, 2026-11-29: a real flow solve, statement piece; then a still view of one weir at higher fidelity.
- The model views (mesh, depth, speed, Froude, tracers), the discharge and the camera rows sit in Dev, which is always on while the weir is remodelled.
- One visual change at a time. Tom judges each one live, in motion.
- No sound layer until Tom names one.

## Direction

| Stage | Holds | State |
|---|---|---|
| 1 to 13 | Creek, solve, water, fish, forest, the stream keeper's year | Built, then cut back on 2026-11-29 |
| 14 | Step logs as weirs in the bed; the pour sheet over each log; white foam | Built |
| 15 | Strip to a still weir view: no game, no decor, one camera | Built |
| 16 | Fidelity on the weir | Next |

The keeper plans ([salmonrun-keeper.md](../plans/salmonrun-keeper.md), [salmonrun-keeper-build.md](../plans/salmonrun-keeper-build.md)) are superseded.

## Controls

The page shows no controls but mute and Dev. Nothing on the page answers a click.

| Slot | Holds |
|---|---|
| Choice, actions, slider, key strip, Settings | None |
| Dev (always on: the page adds `?dev` to its address; Tom, 2026-11-29) | Model: View (Scene, Depth, Speed, Froude), Mesh, Tracers, Discharge. Camera: eye and look xyz, lens, Copy of the `CAM` line for `src/setup.ts`. |

A pointer move, a press or a key wakes a sleeping page; that is all input does.

## Renderer and libraries

| | |
|---|---|
| Stack type | Scene |
| Tier | three.js |
| Libraries | three, simplex-noise |
| Importmap | Word for word |

TypeScript: `src/` builds to `dist/main.js` (`tools/build.mjs`). The load order runs `setup`, `sim/solve`, `sim/fine`, `world/ground`, `world/logs`, `water/surface`, `water/mist`, `water/foam`, `water/pour`, `fish/body`, `fish/school`, `view/tracers`, `view/camera`, `view/light`, `loop`, `main`.

## Shared modules

| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `pageReady`, `stage`, `buildSteps`, `idle`, `onQuality`, `pixelRatio`, `reduced`, `whenVisible` |
| `shared/intro.js` | `intro` |
| `shared/daytime.js` | `dayAt` |

## Files

| File | Role |
|---|---|
| `index.html` | The page |
| `src/setup.ts` | Bar spec, renderer, scene, camera, fail line, the view `CAM`, the flow `FLOW` |
| `src/sim/bed.ts` | The grid and the procedural bed: meanders, pools, riffles, log steps, boulders. Each step log is in the bed as a weir, so the creek backs up and pours over it. |
| `src/sim/solve.ts` | The solve's targets and passes, inflow, splash, readback to the CPU |
| `src/sim/*.glsl` | The two solver passes and their shared header |
| `src/sim/fine.ts`, `src/sim/fine/*.glsl` | The fine fluid: eddies over the solve's flow; carries streak dye and foam |
| `src/world/ground.ts` | Lights, fog, the bed mesh, the valley skirt, world and cell mapping |
| `src/world/detail.ts` | GLSL noise and bump for ground and bark; the `detailed()` material hook |
| `src/world/logs.ts` | A log across each step, and the carving |
| `src/water/surface.*` | The water mesh and the two-pass draw; its vertices read the solve; the Dev model views |
| `src/water/mist.ts`, `src/water/foam.ts` | Mist cards; foam flecks |
| `src/water/pour.ts` | The pour over each step log, drawn as its own sheet |
| `src/fish/body.ts` | Procedural chum and pink bodies, the tail wave and the spawning colours |
| `src/fish/school.ts` | The run below the weir: holding, pushing, leaping |
| `src/view/tracers.ts` | Dev tracers that ride the solved flow |
| `src/view/camera.ts` | The view from `CAM`, the Dev camera rows' handlers |
| `src/view/light.ts` | The one light: a fall morning |
| `src/loop.ts`, `src/main.ts` | Frame loop, sleep and wake, resize and spin-up |

## For BYY

Tom, 2026-11-29: "a small carved line on the step log, for BYY". `world/logs.ts` cuts "for BYY" into the top of the lower step log, 40 cm in from the first dry point at its near-bank end. A strip follows the bark 1.2 cm proud; its canvas draws each letter dark, then pale wood shifted down-right inside it, so the inner wall toward the light falls in shadow. Letters stand about 5 cm tall. Nothing on the page points to it.

## View and light

| | |
|---|---|
| Camera | `CAM` in `src/setup.ts`: on the near bank, 2.3 m up, past the lower step log's near end, looking along the log (lens 38°). The pool sits on the left, the pour in the middle, the whitewater on the right. |
| Flow | 2.4 m³/s (`FLOW`), a fall flow: about 19 cm over the lower log's crest |
| Light | `view/light.ts`: `dayAt(9)`, cloud 0.45; the sun at 1.3 x level x (1 - 0.65 x cloud); the sky fill blends toward grey-green with cloud. The mist takes the same cloud. |

## Under the water

The view stays above the water. When the camera's eye is under the surface at its spot (`surfaceAt` in `water/surface.ts`):

| Part | How |
|---|---|
| Fog | Tannin brown, 0.1 to 2.8 m; the clear colour matches it |
| Light | The sun at 30 % and the sky at 35 %, both tinted amber, for the frame only |
| Surface | Drawn from below (the water mesh is double-sided): Snell's window shows the sky through a 97° cone with a brighter rim; outside it the underside mirrors dark water and warms toward the window; foam shades it |
| Hidden | Mist and foam flecks (`userData.above`) |

## Flow solve

| | |
|---|---|
| Grid | 192 x 384 cells of 12.5 cm: a reach 24 m wide and 48 m long |
| Channel | 8 to 12 m wide (Tom: "a tiny amount smaller"), bends swinging 3 m; a broad U-shaped bed (flat bottom, steep sides); a 0.8 % fall; riffle bars 30 cm high back a slow pool up behind each. Pools sink 0.75 to 1.1 m under the bank foot. Widened 2026-11-29 (Tom: more room for the salmon). |
| State | Half or full float target: depth, face velocity x, face velocity y, foam |
| Scheme | Staggered grid. Pass 1: semi-Lagrangian advection of face velocities, surface-slope gravity, implicit Manning friction (n = 0.04), a velocity cap. Pass 2: upwind depth update, inflow, a splash impulse where a fish leaps or lands. |
| Step | 8 ms; up to 6 steps a frame |
| Edges | Sides and upstream edge are walls. Inflow enters the wet cells of the first six rows. The downstream edge lets water leave at critical speed. |
| Wet and dry | A cell under 2 mm is dry; a dry cell above the wet surface acts as a wall |
| Foam | Carried by the cell-centre flow. Made where the Froude number passes 0.8 and where the surface falls 1.5 cm a cell. Foam rises toward what the water makes there (at most 1) and never past it, so it cannot pile up; past the source it only decays. It lasts 18 s in still water and 4 s in water over 1.3 m/s, so fast water breaks it up. Checked 2026-11-29: summer 0.08 in the pool above the lower log, 0.33 below it; fall 0.19 and 0.38; the winter flood 0.40 and 0.47. No cover climbs over time. |
| Spin-up | 3600 steps in three idle chunks, then 450 fine steps with the solve (15 s of creek) in three more. About 1.4 s on a desktop. |
| CPU copy | `readRenderTargetPixelsAsync`; cell-centre depth and velocity in `field` |

Checks on 2026-11-29, at 2 m³/s: stored volume steady at 108.6 m³; no NaN; wetted width 5 to 10 m; side edges dry; mean downstream speed 0.7 m/s; peak 3.1 m/s at the log steps.

## Render pipeline

| Pass | Target | Does |
|---|---|---|
| Solve | Two float targets, 192 x 384 | Pass 1 velocities, pass 2 depth and foam |
| Fine fluid | Half-float targets, 384 x 768 (`sim/fine.ts`) | Each frame: carry the velocity, pull it toward the solve's flow, vorticity confinement, 18 pressure sweeps, then carry the dye and foam with a MacCormack step |
| Under | Half-float target with a depth texture | The bed, banks and fish, without water or tracers |
| Scene | Canvas | The bed and banks, then the water, foam flecks and mist |

The water shader (`surface.frag.glsl`) pastes `WATER` from `shared/water.js` and uses `wtChopN`, `wtFoot`, `wtFresnel` and `wtGlint`.

| Part | How |
|---|---|
| Absorption | The ray's path to the bed or a fish from the depth texture; tannin absorbs per metre (1.2, 2.4, 4.6) in red, green, blue |
| Refraction | The bed read at a screen offset from the surface normal; a ray that lands above the water keeps the straight one |
| Ripples | The dye's streaks as surface relief, carried by the fine flow, never reset; a fine chop on top stirs in time only. Faster water is rougher. |
| Dye | New dye from time-varying noise at the shore, boulder tops and inflow; the fine flow's shear and eddies draw it into streaks, seams and curls |
| Mirror | Dark forest at the horizon, overcast sky above, and overhead a canopy of dark crowns with bright gaps; the ripples carry it. The mirror never drops under 3.5 %, so the canopy shows from above; a soft sun glint |
| Foam | White foam, as the pour's, in the dye's g channel: fed in full by the solve's foam cover; the lace starts at 0.25 and is full at 0.6, never past the local supply, carried off in trails that fade over about 25 s. Up to 9000 flecks (`water/foam.ts`) ride the readback flow on top. |
| Pour | The solve is a height field and cannot curl over, so `water/pour.ts` draws each step log's pour as a sheet: 64 columns along the crest. Each column takes the crest's depth and speed from the readback (at least critical speed), clings to the bark until gravity can no longer bend it round, then falls free to 5 cm under the pool's surface. Thin sheets show amber; streaks slide down at the fall's speed; air whitens it as it falls, and it tears into spray at the foot. |
| Mist | 14 soft cards (`water/mist.ts`) drift down the channel 0.2 to 0.9 m above the water; the shader moves them; soft where they meet the bank. The light's cloud (0.45) sets how much. |
| Shore | Water thinner than 3 cm along the view fades into the bed, per pixel from the depth texture, so the edge never steps with the grid |

## Bank

| Part | How |
|---|---|
| Ground | Vertex colours: gravel and mud below the waterline, moss near the water, needle duff up the bank, a dark splash line; bed and bank blend by height over 16 cm with a noisy edge. Grey boulders with moss caps when dry. A fine colour grain and a bump in the shader; grey (gravel) ground takes a pebble pattern and a pebble bump. |
| Valley | A 120 m skirt at 1 m cells carries the banks past the grid; the sides climb steeply. Inside the grid it drops 3 m out of sight. |
| Step logs | One across each step, built into the bed as a weir; the log mesh and the bed share `STEP_LOGS`. Its top stands 22 cm above the still pool and sags in the middle. |
| Haze | Fog from 14 m to 62 m, grey-green |

## Fish

| | |
|---|---|
| Count | Four shoals of 60 instances: chum male, chum female, pink male, pink female. 36 fish in the water at once. Chum 66 to 82 cm, pink 48 to 60 cm; males 6 % longer, females 5 % shorter. |
| Body | One unit-long mesh per shoal: 34 sections, 14 sides, a deep forked tail, dorsal, adipose and anal fins, paired pectoral and pelvic fins. Males grow a hooked kype; the pink male a 7 % hump. |
| Motion | A tail wave in the vertex shader; it beats faster and wider with effort |
| Colour | Chum male: olive, bold maroon and green bars, a dark head, a pale jaw. Chum female: duller, a dark band along the side. Pink male: dark spotted back, rosy flank. Pink female: silver-olive, spotted. Fins dark; chum lower fins white-tipped. |
| Depth | 7 to 14 cm under the surface, clear of the bed; under 25 cm of water the back and dorsal fin break the surface |

Each fish reads the solved flow (a readback every 0.2 s) and swims against it. `fish/school.ts` runs them. A new fish arrives in the pool 1.5 to 6.5 m below the lower log about every 2 s while fewer than 36 are in: chum 55 %, half of each sex.

| Mode | Does |
|---|---|
| Hold | Keeps station in slow, deep water; sways (yaw ±6°, nose ±4°); drifts into loose groups within 2 m; jostles under 0.5 m |
| Push | Moves upstream at up to 0.3 m/s; bursts to 2.6 m/s through water over 1.1 m/s; only a leap takes it over the log |
| Leap | 0.6 to 1.8 m below the log, about once in 12 s of pushing; off with reduced motion. A leap that clears the log goes on upstream; one that falls short pushes again. |
| Up | Swims upstream past the log and leaves 8 m above it |

## Quality and performance

| | |
|---|---|
| Frame states | Lively 3 s after input at full rate; drifting at 30 fps; asleep 60 s after input, eased over 2 s; hidden stops at once |
| Reduced motion | The flow runs only for 3 s after input |
| Pixel ratio | `pixelRatio()` and `onQuality` |
| Not done | The grid rung from `shared/detail.js`; the frame rate on a visible pane and on a phone |

## Known gaps

- No menu icon yet, so `shared/favicons/salmonrun.png` is missing and the page logs one 404.
- A still view sleeps 60 s after the last pointer move or key, like every toy.
