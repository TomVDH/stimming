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

> [!note] Decor is off
> Tom, 2026-11-29: "take off decor -- lets just keep the creek". `DECOR` in `src/setup.ts` is false: no trees, ferns, nurse logs or bear until the water looks right. The vision gets redone after that.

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
| 8 | Salmon look: four kinds, kype, hump, fins, spent look, backs in the shallows | Built |
| 9 | Salmon behaviour: the run by season, groups, pairing, digging, spawning, spent, carcasses | Built |
| 10 | Eggs, flood, fry and the tally card | Built |
| 11 | Underwater shot | Built |
| 12 | Bear | Built |
| 13a | "for BYY" carved on the lower step log | Built |
| 13b | Eight diorama steps: shot, light and weather per step | Built |
| 13c | Field-guide cards: a card of salmon facts per step | Built; awaits Tom's look |
| 13 | The rest of the stream keeper's year | Planned: [salmonrun-keeper.md](../plans/salmonrun-keeper.md), build plan [salmonrun-keeper-build.md](../plans/salmonrun-keeper-build.md) |

## Controls

| Slot | Holds |
|---|---|
| Top left (choice) | Piece (segments): Touch, Log, Boulder, Gravel. Locked to Touch outside summer. |
| Bottom left (actions) | Next season (`N`): the year jumps to the next season's start. Free look (`F`): drag to turn, scroll to zoom, right-drag to pan; `F` again hands the camera back to the director, which eases from where it stands. |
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

TypeScript: `src/` builds to `dist/main.js` (`tools/build.mjs`). The load order runs `setup`, `sim/solve`, `sim/fine`, `world/ground`, `world/logs`, `world/ferns`, `world/trees`, `water/surface`, `water/mist`, `water/foam`, `water/pour`, `fish/body`, `fish/school`, `view/tracers`, `view/camera`, `loop`, `input`, `main`.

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
| `src/sim/bed.ts` | The grid and the procedural bed: meanders, pools, riffles, log steps, boulders. Each step log is in the bed as a weir, so the creek backs up and pours over it. |
| `src/sim/solve.ts` | The solve's targets and passes, inflow, touch, readback to the CPU |
| `src/sim/*.glsl` | The two solver passes and their shared header |
| `src/sim/fine.ts`, `src/sim/fine/*.glsl` | The fine fluid: eddies over the solve's flow; carries streak dye and foam |
| `src/world/ground.ts` | Lights, fog, the bed mesh, the valley skirt, world and cell mapping |
| `src/world/detail.ts` | GLSL noise and bump for ground and bark; the `detailed()` material hook |
| `src/world/logs.ts` | A log across each step; three nurse logs on the banks |
| `src/world/ferns.ts` | 240 sword ferns: arching fronds with cut-out leaflets |
| `src/world/trees.ts` | 34 cedar and hemlock trunks with flared, fluted bases |
| `src/water/surface.*` | The water mesh and the two-pass draw; its vertices read the solve; the Dev model views |
| `src/water/pour.ts` | The pour over each step log, drawn as its own sheet |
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

## For BYY

Tom, 2026-11-29: "a small carved line on the step log, for BYY". `world/logs.ts` cuts "for BYY" into the top of the lower step log, 40 cm in from the first dry point at its near-bank end. A strip follows the bark 1.2 cm proud; its canvas draws each letter dark, then pale wood shifted down-right inside it, so the inner wall toward the light falls in shadow. Letters stand about 5 cm tall. Nothing on the page points to it.

## Bear

`bear/rig.ts` draws a black bear from simple solids (about 1.5 m long): barrel, shoulder hump, head with a tan muzzle and round ears, four legs with hip and knee joints. `bear/walk.ts` runs one visit a fall:

| Phase | Does |
|---|---|
| Away | Waits until 12 s after the first carcass of the fall; never with reduced motion |
| In | Leaves the trees 5 m past the bank on the carcass's side, at 0.9 m/s |
| Wade | Walks the bed at 0.5 m/s; each footfall splashes the water and scatters fish within 2.5 m |
| Take | Head down for 2.5 s; the carcass goes, a salmon shows in its jaws |
| Out | Walks back into the trees |

The gait swings each leg a quarter cycle after the last. While the bear wades or takes, the fall follow shot aims at it.

## Under the water

When the camera's eye is under the surface at its spot (`surfaceAt` in `water/surface.ts`):

| Part | How |
|---|---|
| Fog | Tannin brown, 0.1 to 2.8 m; the clear colour matches it |
| Light | The sun at 30 % and the sky at 35 %, both tinted amber, for the frame only |
| Surface | Drawn from below (the water mesh is double-sided): Snell's window shows the sky through a 97° cone with a brighter rim; outside it the underside mirrors dark water and warms toward the window; foam shades it |
| Hidden | Mist and foam flecks (`userData.above`) |

## Placing

`keeper/edits.ts` (tested in `tests/salmonrun-edits.test.mjs`) writes pieces into the bed's height and gravel arrays; `play/place.ts` turns presses into pieces and refreshes the bed texture and the ground mesh. The solve and the fine fluid answer on their own.

| Piece | Budget a year | Creek cap | In the bed |
|---|---|---|---|
| Log | 3 | 9 | A 0.36 m band, 0.3 m wide, along the log; a bark mesh lies on it |
| Boulder | 6 | 18 | A 0.45 m bump, radius 0.6 m; grey stone in the ground colours |
| Gravel | 20 m² | none | A 0.5 m disc, lifted 3 cm, marked as gravel; shows pale through the water |

Refused: within 1 m of the grid edge or a step log, a boulder or gravel on dry bank, past the budget or the cap. Only this summer's pieces can be picked up. Winter floods wash painted gravel away (stage 10).

## Eggs, flood, fry, tally

`keeper/tally.ts` (tested in `tests/salmonrun-tally.test.mjs`) holds the maths; `play/tally.ts` runs the seasons, the flood and the card; `play/fry.ts` the fry.

| Part | How |
|---|---|
| Redd ovals | A byte per cell (`reddTex`) lightens the ground: a 1.2 by 0.8 m oval that grows as she digs; a lost redd's oval washes out over 3 s |
| Winter scour | Water over 1.5 m/s for 4 s on end takes a redd, and washes a gravel patch bare |
| Fry | 30 visible fry for each redd that lived, 400 at most; they come up over the first 15 % of spring, hold in water under 20 cm and 0.3 m/s, dart now and then, and leave downstream as smolts after two thirds of spring |
| Next | Surviving redds x 500 fry (20 % of 2500 eggs) x 1.5 % back from the sea, clamped to 40 to 160 |
| Card | Top right: the year, then Run, Redds, Winter, Fry, Next. Each number fills in at its season's end; a new summer clears the year and keeps Next. |

Checks on 2026-11-29 (fast-forward): with 20 suitable gravel patches, 8 redds were dug, the flood took 2, and 1500 fry came up at the old 250 a redd; at 500 a redd that year returns 45. A year with no gravel digs no redds and returns the floor of 40.

## Steps

`keeper/steps.ts` (tested in `tests/salmonrun-steps.test.mjs`) splits the year into eight diorama steps. Each holds a shot, an hour and a weather; `play/year.ts` eases the light to the step over about 5 s.

| # | Step | When | Shot | Light |
|---|---|---|---|---|
| 1 | The creek in summer | Summer | plan | 15.5 h, clear |
| 2 | Home from the sea | Fall, to 25 % | return | 7.6 h, mist 0.6 |
| 3 | The run | Fall, to 50 % | follow | 10 h, 0.4 |
| 4 | Spawning | Fall, to 85 % | redd | 12.5 h, 0.3 |
| 5 | Death feeds the forest | Fall, last 15 % | forest | 17.6 h, rain 0.7 |
| 6 | Eggs in the gravel | Winter | wide | 17.2 h, 0.85 |
| 7 | Alevins and fry | Spring, to 50 % | gravel | 8.5 h, 0.2 |
| 8 | Out to sea | Spring, last half | shallows | 10.5 h, 0.1 |

## Field-guide cards

`keeper/cards.ts` (tested in `tests/salmonrun-cards.test.mjs`) holds a card per step: the step's name and three or four facts of 80 characters at most. `play/guide.ts` shows it bottom left, above the bar, and fades it over 0.9 s at each new step (a cut with reduced motion). "In this creek" marks the toy's own rules.

| Source key | Source |
|---|---|
| dfo-pink-2024 | DFO Canadian Science Advisory Secretariat, Fraser River pink salmon (2024): obligate 2-year cycle, even and odd cohorts, spawning mid-August to early October, about 18 months at sea, fry to the estuary soon after emergence. <https://waves-vagues.dfo-mpo.gc.ca/library-bibliotheque/4127622x.pdf> |
| beacham-1982 | Beacham, fecundity of coho and chum in the northeast Pacific (Can. J. Zool. 1982): BC chum return mainly at 3 and 4 years, some at 5; about 3,200 to 3,450 eggs at 58 cm. <https://fisherybulletin.nmfs.noaa.gov/sites/default/files/pdf-content/1982/804/beacham.pdf> |
| usgs-home | USGS FAQ, how salmon find their home stream (smell). <https://www.usgs.gov/faqs/how-do-salmon-know-where-their-home-when-they-return-ocean> |
| usgs-die | USGS FAQ, why salmon change colour and die after they spawn (they stop eating in fresh water; Pacific salmon die after spawning). <https://www.usgs.gov/faqs/why-do-salmon-change-color-and-die-after-they-spawn> |
| adfg-pink | Alaska Department of Fish and Game, pink salmon species profile (the male's hump). <https://www.adfg.alaska.gov/index.cfm?adfg=PinkSalmon.main> |
| dfo-cycle | DFO Pacific, salmonid life cycle education sheet (redds, spawning). <https://www.pac.dfo-mpo.gc.ca/education/docs/salmonid-cycle-salmonide-eng.pdf> |
| reimchen | Reimchen lab, University of Victoria, salmon and forest: bears carry carcasses into the forest; up to 75 % of nitrogen in trees with major carcass access from salmon (an upper bound). <https://web.uvic.ca/~reimlab/salmonforest.html> |
| fws-stages | US Fish and Wildlife Service, salmon life stage sheet: chum and pink eggs hatch after 8 to 16 weeks, timing set by water temperature. <https://www.fws.gov/sites/default/files/documents/06_Life%20Stage%20Cheat%20Sheet.pdf> |
| fws-alevin | US Fish and Wildlife Service, alevin fact card: yolk sac, about 8 weeks for chum. <https://www.fws.gov/sites/default/files/documents/09_Salmon%20Facts%20Cards-Alevin.pdf> |
| nas-2005 | National Academies, Arctic-Yukon-Kuskokwim salmon, chapter 1: fry emerge in spring, mostly at night; most pink and chum start for the sea within a few days. <https://nap.nationalacademies.org/read/11080/chapter/4> |
| toy | The toy's own rules, in this doc |

The DFO life cycle sheet (dfo-cycle) was not read in full; its two facts (the redd, males fighting) are general salmon biology. The 75 % nitrogen figure is the Reimchen lab's upper bound.

## Camera

`keeper/shots.ts` (tested in `tests/salmonrun-shots.test.mjs`) holds the shots; the step picks one; `view/director.ts` eases between them over 3.5 s.

| Shot | When | Aim |
|---|---|---|
| plan | Summer | High over the lower step, near top-down |
| return | Fall, Home from the sea | Low at the foot of the reach, the run coming up toward the lens |
| redd | Fall, Spawning | Low and close on a digging female; a pairing female, or the run, when none digs |
| forest | Fall, Death feeds the forest | On the bank over the bear, or the nearest carcass |
| follow | Fall | On the bank; follows the densest 3 m square of fish, settling over 2 s |
| leap | Fall, when a fish leaps; at most once a minute, for 4 s | Low beside the fish; cuts in, eases out |
| wide | Winter | High and wide over the flood and the forest |
| gravel | Spring, first half | Under the water, 15 cm off the bed, 1.1 m below a live redd, tilted up toward the surface; falls back to shallows with no live redd |
| shallows | Spring, second half | Low over the shallows |

Reduced motion: cuts instead of moves, and no leap cut.

## Flow solve

| | |
|---|---|
| Grid | 192 x 384 cells of 12.5 cm: a reach 24 m wide and 48 m long |
| Channel | 8 to 12 m wide (Tom: "a tiny amount smaller"), bends swinging 3 m; a broad U-shaped bed (flat bottom, steep sides); a 0.8 % fall; riffle bars 30 cm high back a slow pool up behind each. Pools sink 0.75 to 1.1 m under the bank foot. Widened 2026-11-29 (Tom: more room for the salmon). |
| Wet water | Summer 322 m² at 8 to 12 m (364 m² at 9 to 13 m); fall 403 m², 132 m² of it deeper than 40 cm; the flood 469 m² and still off the grid's side walls |
| State | Half or full float target: depth, face velocity x, face velocity y, foam |
| Scheme | Staggered grid. Pass 1: semi-Lagrangian advection of face velocities, surface-slope gravity, implicit Manning friction (n = 0.04), a velocity cap. Pass 2: upwind depth update, inflow, touch. |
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
| Mist | 14 soft cards (`water/mist.ts`) drift down the channel 0.2 to 0.9 m above the water; the shader moves them; soft where they meet the bank. The step's weather sets how much: none in summer, most on the misty return. |
| Shore | Water thinner than 3 cm along the view fades into the bed, per pixel from the depth texture, so the edge never steps with the grid |

## Bank and forest

| Part | How |
|---|---|
| Ground | Vertex colours: gravel and mud below the waterline, moss near the water, needle duff up the bank, a dark splash line; bed and bank blend by height over 16 cm with a noisy edge. Grey boulders with moss caps when dry. A fine colour grain and a bump in the shader; grey (gravel) ground takes a pebble pattern and a pebble bump. |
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

Each fish reads the solved flow (a readback every 0.2 s) and swims against it. `fish/school.ts` runs them; `keeper/redds.ts` (tested in `tests/salmonrun-redds.test.mjs`) holds the redd rule.

| Season | The run |
|---|---|
| Summer | 8 early fish hold in the pools |
| Fall | The run (90 in year one; later the tally's Next) arrives from downstream over the first 60 % of fall: chum 55 %, half of each sex |
| Winter | Every live fish goes spent; one mid-leap or mid-dig finishes first |
| Spring | Carcasses and the spent are gone |

| Mode | Does |
|---|---|
| Hold | Keeps station in slow, deep water; sways (yaw ±6°, nose ±4°); drifts into loose groups within 2 m; jostles under 0.5 m |
| Push | Moves upstream at up to 0.3 m/s; bursts to 2.6 m/s through water over 1.1 m/s |
| Leap | Below a log step, about one push in 25 s; off with reduced motion |
| Pair | A ripe female (fall, past 15 % and 15 s in the reach) swims to the nearest painted gravel within 10 m that suits a redd now, and claims a site within 3 m. One or two males of her species attend just downstream; the larger chases the other off now and then. |
| Dig | 20 to 40 s: bouts on her side (70°) with fast tail beats; each beat lifts a puff of gravel (`fish/plume.ts`); the redd's `dug` grows |
| Spawn | 3 s side by side, shivering; the redd gets 2500 eggs |
| Spent | Fades over 30 s, drifts to slack water, dies |
| Dead | A carcass on the bed, on its side; washes down in water over 1 m/s |
| Flee | A touch within 2.5 m sends it away for 1.5 to 2.5 s |

The creek has its own spawning gravel: 14 patches (0.7 to 1.1 m wide) on the channel margins, clear of the steps, marked 0.75 in `bed.gravel`. Floods never wash it; they wash painted gravel (1). A year with no input digs about 13 redds and returns about 53.

Redd rule: gravel (the creek's own or painted), depth 15 to 50 cm, speed 0.3 to 0.8 m/s, no redd within 1 m. The fall rain pulses lift the flow to about 2.6 m³/s, so gravel must sit where the fall flow stays gentle.

Checks on 2026-11-29 (fast-forward `__qa.advance`): with 20 gravel patches painted at mid-fall on suitable spots, 7 redds were dug by the end of fall, eggs in several, two digs finishing into winter. With gravel painted at early-fall flow, most patches turned too fast later and 1 to 2 redds were dug.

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
