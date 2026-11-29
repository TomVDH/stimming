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

- Tom's choices, 2026-11-29: scenic river, a real flow solve, statement piece. Later the same day: a stream keeper's year, with a camera that moves with the story (see the plans).
- The model views (mesh, depth, speed, Froude, tracers) show only under `?dev`.
- Each stage is one visual change. Tom judges each one live, in motion.
- No sound layer until Tom names one.

## Direction

| Stage | Holds | State |
|---|---|---|
| 1 | Scaffold, bed, flow solve, Dev model views, camera rows | Built |
| 2 | Water look: tannin depth, surface, foam, reflection | Built |
| 3 | Fish: the school and its behaviour | Built |
| 4 | Bank and forest; then the fine fluid and foam | Built |
| 5 | Year clock: seasons, flow schedule, season light, Next season | Built |
| 6 | Camera director: a shot per season, eased moves, a leap cut | Built |
| 7 | Placing: logs, boulders, gravel in the live bed | Built |
| 8 | Salmon look: four kinds, kype, hump, fins, spent look, backs in the shallows | Built; awaits Tom's look |
| 9 to 13 | The rest of the stream keeper's year | Planned: [salmonrun-keeper.md](../plans/salmonrun-keeper.md), build plan [salmonrun-keeper-build.md](../plans/salmonrun-keeper-build.md) |

## Controls

| Slot | Holds |
|---|---|
| Top left (choice) | Piece (segments): Touch, Log, Boulder, Gravel. Locked to Touch outside summer. |
| Bottom left (actions) | Next season (`N`): the year jumps to the next season's start |
| Bottom right (slider) | None |
| Key strip | None |
| Settings | None |
| Dev (`?dev`) | Model: View (Scene, Depth, Speed, Froude), Mesh, Tracers, Discharge (holds until the next season). Fish: Fish look (one of each kind, still, where the camera looks). Camera: Shot (auto, or one shot to edit and hold), eye and look xyz, lens, Copy of the shot's line. |

| Gesture | Does |
|---|---|
| Click or tap | Touch: lifts the water 5 cm, fish within 2.5 m burst away. Summer with a piece: places a boulder, gravel, or a 3 m log across the flow; on a piece placed this summer, picks it up. |
| Drag | Summer: Log lays a log from start to end (2 to 6 m); Gravel paints as it goes |
| Keys | `N` next season; any key wakes the page |
| Wheel, pinch, tilt | Nothing |

## Renderer and libraries

| | |
|---|---|
| Stack type | Scene |
| Tier | three.js |
| Libraries | three, simplex-noise |
| Importmap | Word for word |

TypeScript: `src/` builds to `dist/main.js` (`tools/build.mjs`). The load order runs `setup`, `sim/solve`, `sim/fine`, `world/ground`, `world/logs`, `world/ferns`, `world/trees`, `water/surface`, `water/mist`, `water/foam`, `fish/body`, `fish/school`, `view/tracers`, `view/camera`, `loop`, `input`, `main`.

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
| `src/sim/fine.ts`, `src/sim/fine/*.glsl` | The fine fluid: eddies over the solve's flow; carries streak dye and foam |
| `src/world/ground.ts` | Lights, fog, the bed mesh, the valley skirt, world and cell mapping |
| `src/world/detail.ts` | GLSL noise and bump for ground and bark; the `detailed()` material hook |
| `src/world/logs.ts` | A log across each step; three nurse logs on the banks |
| `src/world/ferns.ts` | 240 sword ferns: arching fronds with cut-out leaflets |
| `src/world/trees.ts` | 34 cedar and hemlock trunks with flared, fluted bases |
| `src/water/surface.*` | The water mesh and the two-pass draw; its vertices read the solve; the Dev model views |
| `src/fish/body.ts` | Procedural chum and pink bodies, the tail wave and the spawning colours |
| `src/fish/school.ts` | The fish agents: holding, pushing, fleeing, leaping |
| `src/view/tracers.ts` | Dev tracers that ride the solved flow |
| `src/view/camera.ts` | Camera from `CAM`, the Dev camera rows' handlers |
| `src/loop.ts`, `src/input.ts`, `src/main.ts` | Frame loop and sleep, touch, resize and spin-up |

## The year

`keeper/year.ts` (tested in `tests/salmonrun-year.test.mjs`) runs four seasons: summer 120 s, fall 150 s, winter 90 s, spring 120 s. It steps with the simulated time, so it pauses while the page sleeps. `play/year.ts` eases the solve's flow to the schedule over 4 s and sets the sun and sky from `dayAt` at the season's hour.

| Season | Flow (m³/s) | Light |
|---|---|---|
| Summer | 0.6 | 15.5 h, clear |
| Fall | 0.6 up to 1.5, then 1.5 to 3 with two rain pulses | 9 h, weather 0.45 |
| Winter | Up to the flood peak 7 at t 0.3, then down to 1.5 | 17.2 h, weather 0.85 |
| Spring | 1.5, easing to 0.6 at the end | 8.5 h, weather 0.15 |

Flood check, 2026-11-29: the solve peaked at 6.9 m³/s; the grid's side columns stayed dry; the widest wet row was 9.75 m.

## Placing

`keeper/edits.ts` (tested in `tests/salmonrun-edits.test.mjs`) writes pieces into the bed's height and gravel arrays; `play/place.ts` turns presses into pieces and refreshes the bed texture and the ground mesh. The solve and the fine fluid answer on their own.

| Piece | Budget a year | Creek cap | In the bed |
|---|---|---|---|
| Log | 3 | 9 | A 0.36 m band, 0.3 m wide, along the log; a bark mesh lies on it |
| Boulder | 6 | 18 | A 0.45 m bump, radius 0.6 m; grey stone in the ground colours |
| Gravel | 20 m² | none | A 0.5 m disc, lifted 3 cm, marked as gravel; shows pale through the water |

Refused: within 1 m of the grid edge or a step log, a boulder or gravel on dry bank, past the budget or the cap. Only this summer's pieces can be picked up. Winter floods wash painted gravel away (stage 10).

## Camera

`keeper/shots.ts` (tested in `tests/salmonrun-shots.test.mjs`) holds six shots and picks one per moment; `view/director.ts` eases between them over 3.5 s.

| Shot | When | Aim |
|---|---|---|
| plan | Summer | High over the lower step, near top-down |
| follow | Fall | On the bank; follows the densest 3 m square of fish, settling over 2 s |
| leap | Fall, when a fish leaps; at most once a minute, for 4 s | Low beside the fish; cuts in, eases out |
| wide | Winter | High and wide over the flood and the forest |
| gravel | Spring, first half | Close at the gravel (stage 11 takes it under water) |
| shallows | Spring, second half | Low over the shallows |

Reduced motion: cuts instead of moves, and no leap cut.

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
| Mirror | Dark forest at the horizon, overcast sky above; a soft sun glint |
| Foam | Cream tannin foam in the dye's g channel: fed in clumps by the solve's foam cover, never past the local supply, carried off in trails that fade over about 25 s. Up to 9000 flecks (`water/foam.ts`) ride the readback flow on top. |
| Mist | 14 soft cards (`water/mist.ts`) drift down the channel 0.2 to 0.9 m above the water; the shader moves them; soft where they meet the bank |
| Shore | The last 2.5 cm of water fade into the wet bed |

## Bank and forest

| Part | How |
|---|---|
| Ground | Vertex colours: gravel and mud under water; moss near the water, needle duff up the bank; a dark splash line; grey boulders with moss caps when dry. A fine colour grain and a bump in the shader. |
| Valley | A 120 m skirt at 1 m cells carries the banks past the grid; the sides climb steeply. Inside the grid it drops 3 m out of sight. |
| Step logs | One across each step. Its top stands 22 cm above the still pool, so the running creek pours over its middle. |
| Ferns, trees | Placed from a fixed seed, out of the water and clear of the bank under the camera |
| Haze | Fog from 14 m to 62 m, grey-green |

The first camera frames the lower log step.

## Fish

| | |
|---|---|
| Count | Four shoals of 60: chum male, chum female, pink male, pink female. Chum 66 to 82 cm, pink 48 to 60 cm; males 6 % longer, females 5 % shorter. |
| Body | One unit-long mesh per shoal: 34 sections, 14 sides, a deep forked tail, dorsal, adipose and anal fins, paired pectoral and pelvic fins. Males grow a hooked kype; the pink male a 7 % hump. |
| Motion | A tail wave in the vertex shader; it beats faster and wider with effort |
| Colour | Chum male: olive, bold maroon and green bars, a dark head, a pale jaw. Chum female: duller, a dark band along the side. Pink male: dark spotted back, rosy flank. Pink female: silver-olive, spotted. Fins dark; chum lower fins white-tipped. Spent (`aSpent`): grey, white fungus, a fraying tail. |
| Depth | 7 to 14 cm under the surface, clear of the bed; under 25 cm of water the back and dorsal fin break the surface |

Each fish reads the solved flow (a readback every 0.2 s) and swims against it.

| Mode | Does |
|---|---|
| Hold | Keeps station; slides across to slow, deep water; 6 to 36 s |
| Push | Moves upstream at up to 0.3 m/s; bursts to 2.6 m/s through water over 1.1 m/s |
| Leap | Below a log step, about one push in 25 s leaps; a ballistic arc with a splash at each end. Off with reduced motion. |
| Flee | A touch within 2.5 m sends it away for 1.5 to 2.5 s |

A fish faces upstream and ferries across at a slant. It keeps 55 cm from the next fish and never swims into water under 12 cm. A fish that leaves the top of the reach comes back in at the bottom.

Checks on 2026-11-29: holding fish drift 3.6 cm/s; pushing fish gain upstream; 6 of 20 fish set under the lower step leapt it in 10 s.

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
