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
The sea is Buoy Business's FFT ocean, run live (Tom, 2026-11-29: "this is maybe where a cross over ought to happen").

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
| Bottom right (slider) | Weather: calm to storm; it sets the sea state: wave height, period, chop and whitecaps |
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
| `shared/water.js` | `WATER` (glint, noise) |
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
| `src/sea/sea.ts` | The sea's ring mesh and its shader |
| `src/sea/spectrum.ts` | The sea state: JONSWAP wave systems over three cascades |
| `src/sea/fft.ts` | The live inverse FFT on the GPU |
| `src/sea/foamfluid.ts` | The foam fluid: a flat 2D fluid (512 cells, 512 m round the close rig) that carries roller foam as dye; the method follows Fire and `cloudbottle/fluid.js`; 20 small passes per frame |
| `src/scene/rig.ts` | One rig as blocks |
| `src/ui/bar.ts` | Bar spec |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Waves, 3 cascades | 128 x 128 float target each | `WAVES_FS` | The wave amplitudes at this time |
| FFT, 14 stages per cascade | Two 128 x 128 float targets, in turn | `STAGE_FS` | Turns amplitudes into shift and height |
| Foam memory | Two 512 x 512 float targets, in turn | `FOAM_FS` | A fold lays foam; the foam fades over 2 to 6 s |
| Scene | Screen | `MeshStandardMaterial`; the sea's `ShaderMaterial`; ACES tone map | Rigs, sea, fog |

### Uniforms

The sea (`src/scene/sea.ts`):

| Uniform | Type | Meaning | Range or default |
|---|---|---|---|
| `uC0`, `uC1`, `uC2` | sampler2D | The cascades: R and G shift, B height | 1320 m, 220 m, 44 m tiles |
| `uChopK` | float | Sideways shift gain | 0.9 to 1.6 |
| `uHs` | float | Significant wave height in metres | From the weather |
| `uHero` | float | Height of the hero rollers in metres: four long-crested waves, 95 to 260 m long, in one direction, with wave groups | 0 to 4.5 |
| `uFft` | float | Gain of the FFT ocean; it drops to surface detail in heavy weather | 1 to 0.5 |
| `uKey`, `uKeyDir` | vec3 | The sun or moon in the mirror | `KEY_GAIN` 6 |
| `uDeep` | vec3 | The water body colour | From the hour |
| `uFoam`, `uFoamCol` | float, vec3 | Gain of the small whitecaps where the FFT surface folds; the foam colour | 0.8 to 0.4 |
| `uBreak` | float | How much the hero rollers break: a soft cap on the tallest crests of a group, a smeared trail behind, and a milky green veil of aerated water | 0 to 1 |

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
| Buoy Business (Tom's Havoc project, `lab/ocean/oceanbake.mjs`, `ocean.js`) | Technique: the JONSWAP sea states, the cascades, the fold foam | Tom's own | None needed |

## Tests and QA

`npm run check`. Looks get Tom's eye in the in-app pane.

## Known issues

- Tom, 2026-11-29: the sea needs the look, not advanced physics. The reference is a heavy, dark sea; the surface look is redone: a broad normal for a soft mirror, slick and ruffled patches, a wide sheen and a green crest glow. The foam is redone too: roller crests break in pieces, with smeared trails and a milky veil. The sky waits for its own pass.
- The device must draw to float or half-float targets.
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
