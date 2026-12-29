# Lens bench (`lens/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | Lenzenbank /ˈlɛnzə(n)ˌbɑŋk/ (draft) |
| Motto | None yet |
| Shelf | Lab |
| Stage | concept |
| Series | None |
| Accent | `oklch(0.86 0.09 75)` |
| Sound | No |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

A 50 mm camera lens, sawn in half, stands on a dark bench. A wind-up brass bird hops toward it.
Light from its head and toes runs through the six glass elements. Its picture lands upside down on a ground glass.
A hand turns the focus ring and the aperture ring, and the light follows the real lens maths.

## Rules

One set of lens data (`src/optics.ts`) drives the glass, the light lines and the picture. Nothing is faked.
The sheets in `src/barrel.ts` hold the metal. A thread and its mate start at the same x.
No text or labels on the stage.
The scene shader calls each lamp and matte function once per bounce. Extra copies slow the first load.

## Direction

Tom, 2026-12-19: "I'd like the fidelity and pb/modeling of this to be absolutelyy top notch as well"; "like a camera lens i mean".
Product light on a dark bench. Sawn bright metal, brass threads, satin glass with polished edges.
Plan and next steps: `docs/plans/lens.md`.

The bird is a blockout (Tom, 2026-12-19: "a bit more whimsy too -- in cute ways"). The cute part is in what moves, never in copy or labels.
Shape reference: the brass birdies that photographers squeezed from about 1879. Wide beak, ringed eyes, feathered wing shells.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/plans/bar-v3.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | Aperture: f/2, f/2.8, f/4, f/5.6, f/8, f/11, f/16 |
| Actions | Flash (Space, hold): fires the flash; the bird holds still |
| Slider | Focus: far to 0.45 m |
| How to play | The controls in caps |
| Settings | Quality and Reset |
| Dev (`?dev`) | Lens bench, then the shared glow, grade and output rows |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Nothing |
| Drag | On the focus ring: focus. On the aperture ring: the iris, which clicks into a stop. Elsewhere: look round |
| Hold | Off the rings: fires the flash; the bird holds still until the release |
| Keys | Left and right: focus (Shift: fine). 1 to 7: aperture. Home: reset the view |
| Wheel, pinch, tilt | Nothing |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Shader |
| Tier | Raw WebGL2 |
| Libraries | None |
| Importmap | Word for word |
<!-- /gen:stack -->

A ray tracer in one fragment shader refracts through exact spheres, which a mesh renderer cannot do.

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `whenVisible`, `fitCanvas`, `onQuality`, `reduced`, `stage` |
| `shared/intro.js` | `intro` |
| `shared/gl.js` | `TRI_VS`, `program`, `linked`, `target`, `free`, `bind`, `to`, `tri`, `onContextLoss` |
| `shared/glow.js` | `bloomChain` |
| `shared/grade.js` | `GRADE` |
| `shared/output.js` | `OUTPUT` |
| `shared/devrows.js` | `moduleRows`, `readRows` |
<!-- /gen:shared -->

Local copies of shared code: none.

## Files

<!-- gen:files -->
| File | Role |
|---|---|
| `index.html` | The page |
| `src/optics.ts` | The lens data and the paraxial and exact ray maths |
| `src/barrel.ts` | The metal parts as outlines, baked to two distance sheets |
| `src/bird.ts` | The bird: its shape for the shaders, and its clockwork |
| `src/light.ts` | The light from its head and toes, as legs for the renderer |
| `src/shaders.ts` | The scene tracer, the light lines, the merge and the last pass |
| `src/render.ts` | The targets and passes of one frame |
| `src/main.ts` | The bar, input, camera and loop |
| `src/qa.ts` | Test hooks, on `?qa` only |
| `tests/lens.test.mjs` | Focal length, colour focus, stops, vignetting, near focus |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Card | RGBA16F, mips | `CARD_FS` | Draws the bird as the lens sees it, flat at the bird's distance |
| Picture | RGBA16F | `PICTURE_FS` | Traces 28 rays per colour back from each point of the ground glass |
| Scene | RGBA16F | `sceneFS` | Traces one sample per pixel and joins it to the running mean |
| Light | RGBA16F | `LINE_VS`, `LINE_FS` | Adds each ray leg, then again mirrored in the table |
| Merge | RGBA16F | `MERGE_FS` | Scene plus light |
| Glow | Mip chain | `bloomChain` | Blurs the bright parts |
| Final | Screen | `FINAL_FS` | Adds the glow, more of it inside cut glass, then grade and output |

### Uniforms

| Uniform | Type | Meaning | Range or default |
|---|---|---|---|
| `uSatin` | float | Spread of rays through the cut face | 0.02 |
| `uFrost` | float | Matte veil on the cut face | 0.055 |
| `uKey`, `uFill`, `uRim` | float | Lamp strengths | 7, 2.4, 7 |
| `uWidth` | float | Light line width, in millimetres | 0.11 |
| `uScatter` | float | Extra glow inside cut glass | 0.5 |

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `fitCanvas`, cap 1.5, budget 0.9 MP |
| Slow-frame step | Own watch: a slow 2 s of movement steps the trace down once |
| Idle | The bird's spring runs down after about 48 s; then the loop stops. Any touch winds it |
| Reduced motion | Values jump to their targets. The bird stands still. The flash is dim |
| Start-up | The sheets bake and the shaders link behind the intro |
| Measured | Scene shader link about 2.6 s cold on a busy PC (RTX 3070, 2026-12-19). One sample under 1 ms at 0.9 MP |

## State and storage

| Key | Holds |
|---|---|
| `stimming.lens.look.*` | Dev rows of the toy |
| Dev rows of the shared modules | Saved by `shared/devrows.js` |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| US patent 2,673,491 (expired 1971) | Lens design data | Public domain | Not yet |
| "Nikon SLR Camera cutaway", Wikimedia Commons | Photo, reference only; not shipped | Not needed | No |
