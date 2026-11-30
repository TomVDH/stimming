# Flare stack (`flarestack/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None yet |
| Motto | None |
| Shelf | Lab, tag "Stimming Lab" (no menu tile yet) |
| Stage | None |
| Series | None |
| Accent | `oklch(0.8 0.16 60)` |
| Sound | No |
| Legacy build | No |
| Signed off | No |
<!-- /gen:identity -->

## Idea

An oil rig stands in the open sea, seen from near the water. A second rig stands far away for scale.
The hand operates the close rig. The scene runs on the daytime clock.
The build is at step 2 of `docs/plans/flarestack.md`: grey blocks, the sea, a plain sky.

## Rules

- One visual change per step. Tom judges each step live before the next one starts.
- Rigs are built in code. A downloaded model needs Tom's yes.
- No sound layer without Tom's ask.
- Copy lines from another toy into this toy; never edit `shared/` from this toy's chat.

## Direction

Tom, 2026-11-29: one rig close, one far away; clouds and atmospheric light; a cataclysm, kind not decided.
The cataclysm comes after the MVP, as its own bean.

## Controls

<!-- gen:bar -->
Bar: v2.

| Slot | Holds |
|---|---|
| Top left (choice) | Hour: Now, Dawn, Day, Afternoon, Golden, Dusk, Blue, Night |
| Bottom left (actions) | None |
| Bottom right (slider) | Weather: calm to storm; it sets the sea's swell, chop, wave sets and whitecaps |
| Key strip | None |
| Settings | Quality, Reset |
| Dev (`?dev`) | Camera bearing, Camera distance, Camera height, Look at height, Lens |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Nothing yet |
| Drag | Nothing |
| Keys | Nothing |
| Wheel, pinch, tilt | Nothing |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Scene |
| Tier | three.js |
| Libraries | `three` |
| Importmap | Word for word |
<!-- /gen:stack -->

The camera looks at lit 3D rigs, and the shared GLSL bundles run in three.js 0.170 materials.

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `stage`, `pageReady`, `whenVisible`, `onReducedChange`, `reduced`, `pixelRatio`, `onQuality` |
| `shared/intro.js` | `intro` |
| `shared/daytime.js` | `dayClock`, `HOURS` |
| `shared/water.js` | `WATER` |
| `shared/weather.js` | `weather` |
<!-- /gen:shared -->

Local copies of shared code: none.

## Files

<!-- gen:files -->
| File | Role |
|---|---|
| `index.html` | The page |
| `src/main.ts` | Boot |
| `src/setup.ts` | Stage, canvas, renderer, intro, storage |
| `src/state.ts` | Frame loop state |
| `src/loop.ts` | Frame loop and sleep |
| `src/view.ts` | Camera and canvas size |
| `src/scene/world.ts` | Scene, lights, clock |
| `src/scene/sea.ts` | The sea's ring mesh, lifted by the swell; its shader; the weather |
| `src/scene/rig.ts` | One rig as blocks |
| `src/ui/bar.ts` | Bar spec |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Scene | Screen | `MeshStandardMaterial`; the sea's `ShaderMaterial` with `WATER`; ACES tone map | Rigs, sea, fog |

### Uniforms

The sea (`src/scene/sea.ts`):

| Uniform | Type | Meaning | Range or default |
|---|---|---|---|
| `uSwell`, `uChop`, `uSets` | float | Slope gains and wave-set scatter from `weather(k)`; the swell takes the `OCEAN` gain | Weather 0.35 |
| `uKey`, `uKeyDir` | vec3 | The sun or moon in the mirror | `KEY_GAIN` 6 |
| `uDeep` | vec3 | The water body colour | From the hour |
| `uFoam`, `uFoamCol` | float, vec3 | Whitecap cover and colour; cover starts at Weather 0.3 | 0 to 1 |

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `pixelRatio` |
| Slow-frame step | None |
| Idle | The loop stops 60 s after the last input (`?sleep=<ms>` for QA) |
| Reduced motion | No camera drift; the sea stands still |
| Start-up | Shell default |
| Measured | Not measured |

## State and storage

| Key | Holds |
|---|---|
| `stimming.flarestack.hour` | The Hour choice |
| `stimming.flarestack.az`, `.dist`, `.y`, `.ly`, `.fov` | Dev camera rows |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js 0.170.0 | Library | MIT | `CREDITS.md` |

## Tests and QA

`npm run check`. Looks get Tom's eye in the in-app pane.

## Known issues

- The sea mirrors the sky palette's horizon band; the plain sky does not show that band until step 3.
- No favicon until the toy has a menu icon: the page logs one 404.
- Phone sizes show the shell's phone block.

## Legacy build

None.

## History

| | |
|---|---|
| Epic | `stimming-dx20` |
| Plans | `docs/plans/flarestack.md` |
