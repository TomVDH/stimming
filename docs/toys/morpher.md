# Morpher (`morpher/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | Vloeivorm /ˈvluiˌvɔrm/ |
| Motto | Having a bit of a shape crisis. / We beginnen allemaal ergens... |
| Shelf | Main, number 1 |
| Stage | None |
| Series | Odd one out |
| Accent | `linear-gradient(100deg, oklch(0.84 0.17 340), oklch(0.84 0.14 250))` |
| Sound | No |
| Legacy build | No |
| Signed off | Yes (`data-done`) |
<!-- /gen:identity -->

## Idea

A signed-distance shape melts between twenty built-in forms and a freehand drawing while candy-coloured blobs orbit, collide and dissolve into it. Pull the shape to stretch it, then pull farther to break off a blob.
Changing roams eight hidden forms. Twelve named forms can also be picked directly, and Blend controls how readily separate fields join.

## Rules

- Preserve the signed-distance functions, morph weights, spring steps and blob motion.
- Keep the contour vignette's marching-squares drawing in sync with the shader's smooth minimum.
- Morpher is silent; `initPage` keeps `silent: true`.
- The proposed renderer and shared-colour changes are separate from TypeScript ports.

## Direction

One luminous field floats on a dark panel. OKLab colour, a soft rim and capsule trails make the shape and blobs feel elastic without a three-dimensional scene.
A settled shape drifts through hue once a minute. Reduced motion holds its palette and stops roaming after one morph.
Changing holds each form 15 s and morphs on a slower spring than a picked shape; between morphs the form breathes and slowly writhes (`uBr`) (Tom, 2026-12-13: "the timing is way slower").

The Liquid look (Settings, Look) shades the same field as 3D beads of glowing goo: real height, light from inside that grows with thickness, pale translucent rims, a broad dim sheen with no glints, and a soft halo of its own colour on the panel (Tom, 2026-12-13: "less latexy -- more a glowing goo or mass"). It is the default (Tom, 2026-12-13: "the 3d blobs is the upgrade we wanted"); Candy is the flat option (`stimming-lsro`).

## Controls

<!-- gen:bar -->
Bar: v3 (`src/main.ts`).

| Slot | Holds |
|---|---|
| Top left (choice) | `Shape`, stepper: Changing, twelve named forms and Drawing |
| Bottom left (actions) | Draw (D), Split or Merge (P), Clear (C) while blobs or a drawing remain |
| Bottom right (slider) | `Blend`, 0.02 to 0.3, default 0.14 |
| Key strip | click add a blob; drag throw a blob; drag stretch the shape; arrows move the aim |
| How to play (`help`) | Move the aim; add, throw or pull off a blob; D draws; P splits or merges; arrows and Shift arrows move the aim; Space adds; C clears |
| Settings | Shape, Blend, Look (Candy or Liquid) and Quality; Clear is an action |
| Dev (`?dev`) | None |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Adds a blob at the pip |
| Drag | Stretch the shape, pull a blob free or catch and throw an existing blob |
| Draw (D) | Trace one stroke. Close it for a filled shape or leave it open for a rope. Drawing recalls the last stroke until cleared. |
| Split (P) | Separate the shape into two smaller copies along the longer axis. Merge brings them back together. |
| Keys | Arrows move the aim, Shift takes larger steps, Space adds a blob, C clears |
| Wheel, pinch, tilt | None |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Scene; the port list proposes a later move to Shader |
| Tier | three.js WebGL; Canvas 2D for the contour vignette |
| Libraries | three.js 0.170.0; culori 4.0.1 through `shared/stim.js` |
| Importmap | Three.js entry only, as listed in `docs/plans/ports.md` |
<!-- /gen:stack -->

The existing renderer draws one full-screen `ShaderMaterial`; three.js supplies its renderer, camera, uniforms and asynchronous compilation. Canvas 2D suits the small contour diagram.

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `whenVisible`, `reduced`, `onReducedChange`, `fitCanvas`, `oklchRgb`, `onQuality`, `pixelRatio`, `stage`, `idle`, `pageReady` |
| `shared/intro.js` | `intro` |
<!-- /gen:shared -->

`lin()` and `lab()` keep the toy's OKLab conversion and gamut loop. `docs/plans/ports.md` lists `detail()`, `fitRenderer()` and `oklchLinear` for separate behaviour-checked work; this port adopts none.

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | 78 | Page, stage, contour figure, importmap and bundle entry |
| `src/main.ts` | 1088 | Shader, morph physics, blobs, input, renderer and vignette in strict TypeScript |
| `src/drawing.ts` | 58 | Converts a freehand stroke to a signed-distance field |
| `tsconfig.json` | 12 | The toy's strict TypeScript project |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Shape and blobs | Stage canvas | `FRAG` in a three.js `ShaderMaterial` | Blends twenty built-in forms, a drawing, the pip, trails and up to 32 field entries |
| Contours | Vignette canvas | Canvas 2D marching squares | Draws circle and square distance contours with the same smooth minimum |

### Uniforms

| Uniform | Type | Meaning | Range or default |
|---|---|---|---|
| `uRes` | `vec2` | Drawing-buffer size | Renderer size |
| `uK` | `float` | Field blend width | 0.02 to 0.3 |
| `uW[6]` | `vec4[]` | Weights for all 21 forms | Spring-interpolated, one active target |
| `uSplit` | `vec2` | Separation along the longer axis | Zero when merged |
| `uSketch` | `sampler2D` | Signed distance to the drawing | `src/drawing.ts` builds the field on release |
| `uPip`, `uVel`, `uPC` | `vec4`, `vec2`, `vec3` | Pip position, radius, visibility, tail and next colour | Pointer state |
| `uPull` | `vec4` | Shape stretch vector and grab origin | Limited to 0.42 |
| `uBl[32]`, `uBc[32]` | `vec4[]`, `vec4[]` | Blob capsules, OKLab colours and radii | Up to 24 live blobs plus pip trail |
| `uN` | `int` | Live blob and trail entries | 0 to 32 |
| `uSA`, `uSB` | `vec3` | Light and deep shape colours | Weighted OKLab, with hue drift |
| `uTw`, `uSq` | `float`, `vec2` | Mid-morph twist and jelly squash | Spring state |
| `uTime` | `float` | Shape animation clock | Advances unless reduced |
| `uLiquid` | `float` | 1 shades the field as 3D liquid | 1 (Liquid, default) or 0 (Candy) |
| `uBr` | `float` | Breath and slow writhe of the form while Changing roams | 0 to 1, eased |

## Sound

| | |
|---|---|
| Graph | None; `silent: true` |
| Engine | None |
| Voices | None |
| Sleep | Not applicable |

## Quality and performance

| | |
|---|---|
| Pixel ratio | `fitRenderer()` with cap 2 and 3e6-pixel budget; contour `fitCanvas()` budget 6e5 |
| Slow-frame step | More than 20 slow frames sets `lowDpr`, dropping the toy to DPR 1; a Quality change clears it |
| Idle | Physics stops when settled; colour drift requests one frame every 100 ms. The contour loop stops off screen or with reduced motion |
| Reduced motion | One morph only, no continuous roaming or hue drift, fixed colours and simpler spring motion |
| Start-up | Dynamic three.js import, idle yield, `compileAsync()`, `libs`, `build`, `first-frame` |
| Measured | Not measured |

## State and storage

| Key | Holds |
|---|---|
| `stimming.quality` | Site-wide graphics quality |

Shape and Blend are not persisted.

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js 0.170.0 | Renderer and uniforms | MIT | No |
| culori 4.0.1 | Vignette colours through `shared/stim.js` | MIT | No |
| Radiant's Metamorphosis by Paul Bakaus | Inspiration for the Liquid look; our own code | MIT | Credits page |

## Tests and QA

No test file in `tests/`.
Run `npm run build`, then `npm run check`. Compare morphs, blobs, pointer input, reduced motion, the contour figure and console in the in-app pane.
The TypeScript port's frame comparison remains open in `stimming-mk01`.

## Known issues

- Frame and console comparison for the TypeScript port is open: `stimming-mk01`.

## Legacy build

None.

## History

| | |
|---|---|
| Epic | `stimming-3s8z` (code health) |
| Port | `stimming-mk01` |
| Plans | `docs/plans/ports.md` |
| Version | 1.5 in `toys.json` |
