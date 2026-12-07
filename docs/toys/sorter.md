# Parcel sorter (`sorter/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None |
| Motto | None |
| Shelf | Slate, tag "Stimmings Lab"; icon `shared/menu/icons/sorter.js` |
| Stage | None |
| Series | None |
| Accent | `oklch(0.72 0.12 60)` |
| Sound | No |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

A small parcel hub at night. Parcels ride a belt past two gates to three cages.
You flip the gates, so each parcel lands in the cage of its label colour.

## Rules

- The belt logic stays pure in `src/belts.ts`, with no three.js import.
- A gate decides at the moment a parcel reaches it. A later flip does not move it.
- This toy is about flow and timing. It is not a tile puzzle (Robot car park).
- A right cage adds one to the run. A wrong cage or a jam ends it.
- A jam: a gate arm closes on a parcel less than 1.1 units past it. An opening arm never jams.
- A jammed gate holds the parcels behind it. A tap frees it and leaves it straight.
- No sound without Tom's yes.

## Direction

A hub at night, seen at an angle from above. Belts, two gates, three cages, work lamps. No neon.
Later the scale grows a lot (Tom, 2026-12-06: "to hyper-industrali shenzen style -- like insane scale"). Not built.
The dock wall, floor paint, racks and pallets are quiet: no clutter box carries a colour label.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/plans/bar-v3.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | Pace (segments): Calm, Busy, Rush |
| Actions | `Reset` (R): empties the hub and opens both gates straight |
| Slider | None |
| How to play | Tap a gate, 1 2, colours, in a row, jam, R |
| Settings | Quality and Reset |
| Dev (`?dev`) | Gates: snap, bounce. Light: key, fill, work lamps, haze, exposure. Camera: bearing, elevation, distance, look, lens, fit |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Near a gate: flips it, on the press; frees it when jammed |
| Drag | None |
| Keys | 1 far gate, 2 near gate, R reset |
| Wheel, pinch, tilt | None |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Scene |
| Tier | three.js |
| Libraries | three; addons `RoomEnvironment`, `BufferGeometryUtils` |
| Importmap | Word for word |
<!-- /gen:stack -->

A lit 3D hub seen by a camera, so three.js.

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `onQuality`, `onReducedChange`, `pageReady`, `pixelRatio`, `reduced`, `stage`, `whenVisible` |
| `shared/intro.js` | `intro` |
<!-- /gen:shared -->

None.

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | 85 | The page |
| `src/station.ts` | 39 | Boot |
| `src/setup.ts` | 36 | Stage, renderer, intro |
| `src/state.ts` | 16 | Shared values |
| `src/belts.ts` | 213 | Pure belts, gates, parcels, cages |
| `src/loop.ts` | 62 | Frame loop, sleep, reset |
| `src/view.ts` | 48 | Camera, size, slow-frame step |
| `src/input.ts` | 57 | Tap and key input |
| `src/env.ts` | 15 | Reflection room |
| `src/ui/bar.ts` | 68 | Bar spec |
| `src/ui/hud.ts` | 86 | Run and best, cage marks, jam tags |
| `src/scene/world.ts` | 56 | Scene, night light, shared shapes |
| `src/scene/tex.ts` | 53 | Canvas textures |
| `src/scene/merge.ts` | 23 | Joins still parts per material |
| `src/scene/floor.ts` | 55 | Concrete and floor paint |
| `src/scene/hub.ts` | 111 | Dock wall and clutter |
| `src/scene/belt.ts` | 114 | Belts, frames, drums, feed hatch |
| `src/scene/gates.ts` | 92 | Gate arms and their spring |
| `src/scene/cages.ts` | 82 | Roll cages and label colours |
| `src/scene/lamps.ts` | 88 | Work lamps and haze |
| `src/scene/parcels.ts` | 120 | Parcels on the belt and the drop |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Shadow | 2048 and two 1024 depth | PCF | Key and two work lamp shadows |
| Scene | Screen | Standard materials, ACES | Everything |
| Haze | Screen | Additive cone shader | A soft beam under each lamp |

### Uniforms

| Uniform | Type | Meaning | Range or default |
|---|---|---|---|
| `uAmount` | float | Haze strength in the lamp beams | 0 to 0.3, 0.11 |

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `pixelRatio` |
| Slow-frame step | Own watch: over 1/38 s for 2 s drops the pixel ratio; it starts 4 s into play |
| Idle | 60 s after the last input the belts ease to a stop and the loop ends |
| Reduced motion | The gates do not overshoot; parcels do not bounce and turn little; cage marks hold still; the jam arm glows steady. The belts still run: they are the game |
| Start-up | Shell default |
| Measured | 2026-12-06, in-app pane: first frame 0.7 to 1.3 s, also with fresh shaders. Three loads took 4.2 to 6.5 s, with the pane or machine busy |

A stage under 480 px high widens the lens and lifts the hub clear of the bar.
`?sleep=<ms>` shortens the sleep for QA.

## State and storage

| Key | Holds |
|---|---|
| `stimming.sorter.pace` | `calm`, `busy` or `rush` |
| `stimming.sorter.best` | Most parcels sorted in a row, one for all paces |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js 0.170 and addons | Library | MIT | No |

## Tests and QA

`tests/sorter-belts.test.mjs`: routing for each gate state, late flip, right or wrong cage, spawn gap and pace ramp, jam, release, queue and run.

Checked in the pane on 2026-12-06: 1280 px class desktop, 375 x 812, 812 x 375, a tap on a gate, idle sleep, a hidden tab, a lost and restored context, reduced motion.
Not checked: a real phone, Safari, Firefox, High quality under load.

## The hall (`?hall`)

Tom, 2026-12-06: 'shenzen style pls -- automated -- massive hyper', then
'lets pbr, use smart instancing -- and get a better layout -- better shadig -- massive -- skylights -- we can have ToD as well',
then 'a little more of a realistic bus pleas with auto sorting -- lets have a total of 12 colours -- combiend clours too etc'.
Then 'have the boxs i nteh receptacles slowly go into the pits below ... do a good bprpass on the architecuter ... some cuts of the different angles of the buses'.
Then 'Ride a parcel'.
It sits beside the small station. Tom decides whether it replaces the station.
Claude reads "bus" as a main bus; Tom has not confirmed.

| Part | What |
|---|---|
| Main bus | Eight belts side by side, 21 wheel sorters, a chute and three cages each side, a sign with the station's ink |
| Inks | Twelve: six solid, six combined (`src/hall/inks.ts`) |
| Side lanes | 4 floor lanes, 40 on four deck levels, 46 gates each with a swing arm |
| Overhead | A loop sorter, 10 spiral chutes, 3 bridges |
| Roof | Skylights every 24 m, trusses, side windows, sun shafts, lamp rows, stars |
| Time of day | Dawn, Day, Dusk (default), Night on the bar; `shared/daytime.js` |
| Pace | In Settings: Calm, Busy, Rush |
| Pits | Under the bus and atrium receptacles: boxes sink out of sight; a lit strip shows the ink |
| Building | Portal frames, I-beam columns, concrete and ribbed walls, ducts, sprinkler pipes, deck rails, a lit control room |
| Views | Seven cuts that run by themselves, 11 s each: hall, bus, sorter, pit, above, loop, decks |
| Ride | Tap a bus box, or press F (Ride): the camera follows it across the sorter, down the chute and over its pit. A white frame marks the box. Esc, a tap elsewhere, V or 1 to 7 gets off |
| Hands | Tap a box; V or View holds a view; keys 1 to 7, and 0 lets the cuts run |

- Parcels move in the vertex shader (`parcels.ts`). The CPU sends belt distances only.
- `flow.ts` holds the same paths in TypeScript, and the tests use it.
- Still shapes are instanced in 90 m blocks, so the camera can skip blocks. Far cages are simpler.
- The sun's shadow map redraws only when the hour or the view changes; a near view gets finer shadows.
- Reduced motion: no cuts by themselves and no camera drift.
- `?time=<id>` opens one hour and `?view=<id>` one view, for QA. `?sleep=<ms>` shortens the sleep.
- Storage: `stimming.sorter.time`, and the shell keeps the Pace setting.
- Files: `src/hall/` (`run`, `build`, `bus`, `lanes`, `structure`, `roof`, `daylight`, `parcels`, `arms`, `flow`, `inks`, `parts`, `surfaces`, `maps`, `env`, `architecture`, `pits`, `cuts`, `ride`).
- Measured 2026-12-06 in the in-app pane: first frame 0.7 s cached, up to 7 s with fresh shaders (over the 3 s budget); about 50 ms a frame at 1215 px wide. Not measured in a normal browser window or on a phone.

## Known issues

- No sound: each one needs Tom's yes.
- Colour is the only mark on a label and a cage.
- No favicon yet.
- The 3 s first-frame budget is not measured on a cold network or a phone.
- The toy's own class names take the `so-` prefix: the shell owns `.mark`.

## Legacy build

None. Classic builds are gone (Tom, 2026-11-30).

## History

| | |
|---|---|
| Epic | `stimming-p0bu` |
| Plans | `docs/plans/band8-interactive.md`, section 12 |
| Version | None |
