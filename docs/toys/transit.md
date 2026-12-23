<!--
Toy doc. Rules: docs/plans/toy-docs.md. Prose: ASD-STE100, double density. No em dashes.
-->

# Transit hub (`transit/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None yet |
| Motto | None yet |
| Shelf | Lab, tag "Stimmings Lab" |
| Stage | None |
| Series | None |
| Accent | `oklch(0.78 0.09 220)` |
| Sound | No |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

A block of city, cut open: a main station on a viaduct, a monorail over a road full of traffic, trams, a concourse, and two subway lines that cross in an X at the bottom.
Plan: [transit.md](../plans/transit.md). Step 1 of 15 stands: the whole block in grey, at true size, with grey vehicles that stand still. No people yet.

## Rules

- Every size lives in `src/dims.ts`, in metres, with its test. No other module holds a level or a line.
- The walls that face the camera open; the others stand (Tom, 2026-12-23: "a smart wall cutaway").
- An outer wall goes in through `into('front' | 'back' | 'left' | 'right')`, so that it opens.
- Each step of the plan is one commit and one look by Tom.
- No real operator, maker or livery on a vehicle.

## Direction

Tom, 2026-12-23: "much in the style of car park", "pedestrains everywhere", "same style of keen and neatly accurate pbr models".
Tom, 2026-12-23: "little larger - x shaped -- subway".
Tom, 2026-12-23: "more sensible spacing for all of the platforms", "subway a little deeper", "a main train station", "roads -- with busses" and traffic.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/plans/bar-v3.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | None |
| Actions | None |
| Slider | None |
| How to play | Drag, left and right arrows, Home |
| Settings | Quality and Reset (the front again) |
| Dev (`?dev`) | Light: key, rear light, sky fill. Picture: exposure. Cutaway: time and opening angle. Camera: bearing, pitch, distance, look-at point, lens, fit |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Nothing yet |
| Drag | Turns the block: the stage width is half a turn. A release throws it on a little |
| Keys | Left and right arrows: turn 30 degrees. Home: the front again |
| Wheel, pinch, tilt | Nothing |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Scene |
| Tier | three.js |
| Libraries | three; `BufferGeometryUtils` |
| Importmap | Word for word |
<!-- /gen:stack -->

A block with depth and a camera that turns round it is a Scene.

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `onReducedChange`, `pageReady`, `reduced`, `stage`, `whenVisible` |
| `shared/detail.js` | `detail`: the pixel ratio and the slow-frame steps |
| `shared/intro.js` | `intro` |
<!-- /gen:shared -->

Local copies of shared code: none.

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | 61 | The page |
| `src/main.ts` | 38 | Boot |
| `src/setup.ts` | 36 | Stage, canvas, renderer, intro |
| `src/state.ts` | 9 | Frame loop state |
| `src/loop.ts` | 29 | Frame loop and draw |
| `src/view.ts` | 60 | Camera, its turn, and canvas size |
| `src/input.ts` | 57 | Drag and keys |
| `src/dims.ts` | 104 | Every size (pure) |
| `src/traffic.ts` | 143 | Road traffic: lanes, lights and followers (pure). The scene does not use it yet |
| `src/scene/world.ts` | 30 | Scene, camera, key, rear and fill lights |
| `src/scene/grey.ts` | 139 | Part lists, one mesh a kind, the fade and the cuts in the shader |
| `src/scene/build.ts` | 177 | The block, level by level |
| `src/scene/traffic.ts` | 72 | The grey vehicles: size and place |
| `src/scene/cut.ts` | 35 | The smart cutaway: which walls open |
| `src/ui/bar.ts` | 44 | Bar spec |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Shadow | 4096 x 2048 | Depth | Draws once: the block stands still. The outer walls cast no shadow |
| Scene | Screen | `MeshStandardMaterial`, patched | Seven meshes: the solid block, four walls, two tubes |

The patch does three things. All parts fade to the background past the block. A wall drops its pixels over a height that `cut.ts` moves, storey by storey. A tube drops the half that faces the camera.

### Uniforms

| Uniform | Type | Meaning | Range or default |
|---|---|---|---|
| `uOpen` | float | One wall's opening | 0 shut to 1 open |
| `uReach` | vec3 | Where the lines end: left, right and back | 43.5 to 72 m; back 59 to 82 m |
| `uAxis` | vec3 | A tube's direction in x and z; its height in y | From `dims.ts` |

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `detail` from `shared/detail.js`, at the shell's caps |
| Slow-frame step | `detail` |
| Idle | The loop stops when the camera and the walls stand still |
| Reduced motion | A drag turns with no ease and no throw; a wall opens at once |
| Start-up | Shell default. A build error or a failed module shows the fail line |
| Measured | Idle: 0 frames asked for in 2 s, 1280 x 800, in-app pane, 2026-12-23. Frame time: not measured |

## State and storage

| Key | Holds |
|---|---|
| `stimming.transit.*` | Dev row values |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js | Library | MIT | `CREDITS.md` |

## Tests and QA

`tests/transit-dims.test.mjs`: each escalator climbs at 30 degrees and lands on its floor, the subway lines and their escalators keep clear of each other, the lanes fit the road, and each platform lies close to its trains.

## Known issues

- No favicon yet: `tools/favicons.mjs` launches a browser, so Tom runs it.
- A phone held upright shows the middle of the block, not its ends.

## Legacy build

None. Classic builds are gone (Tom, 2026-11-30).

## History

| | |
|---|---|
| Epic | `stimming-vr8w` |
| Plans | `docs/plans/transit.md` |
| Version | None |
