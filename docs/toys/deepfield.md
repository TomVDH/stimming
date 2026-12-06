<!--
Toy doc. Rules: docs/plans/toy-docs.md. Prose: ASD-STE100, double density. No em dashes.
A section marked (gen) comes from toys.json, series.json or the page source.
-->

# Deep Field (`deepfield/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None yet |
| Motto | None yet |
| Shelf | None yet: the Lab entry is its own bean, with Tom's yes |
| Stage | None |
| Series | None yet (Out there, `outthere`, after `stimming-gy43`) |
| Accent | None yet |
| Sound | No |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

A catalog of galaxies and larger, stranger things, seen from Earth. Star Chart's sister in the Out there band.
A hand zooms from x32 down to one stretch of a spiral arm, tilts the object, and steps through the objects.
The MVP holds three: the Milky Way, the Sombrero and the cosmic web.

## Rules

- The plan is `docs/plans/deepfield.md`. Its decisions are Tom's.
- Not Galaxy: no trails, no afterimage pass, dust absorbs, colours from real star populations, no wall-to-wall neon.
- A toy never imports from another toy. Copied craft carries a K mark that names its source.
- Every galaxy's look ports Star Chart's 3C 273 volumetric craft to TSL (Tom, 2026-12-06).
- A guide image needs Tom's yes per file, its licence and a `CREDITS.md` row.
- WGSL `pow()` of a negative base is NaN, and the bloom spreads it. Square signed values with `x * x`; clamp a base to 0 before `pow()`.
- `sstep()` takes edges in either order; WGSL leaves a reversed `smoothstep()` undefined.

## Direction

- Each object stands at its true tilt as seen from Earth. The Milky Way stands at a 30 degree tilt, as the Gaia maps draw it.
- Every visit opens at x32 and glides in to the full view, after the intro.
- Turn is the galaxy's own spin on a flat rotation curve. The arm pattern turns rigid; stars and dust flow through it and never wind up.
- The cosmic web fills space with no edge. Far out it turns to an even speckle.
- Easter egg (Tom, 2026-12-06): past the web's x32, an interpretive view of what lies outside; a further push alludes, at random, to string universes, quantum foam or the multiverse. See the plan.
- Its first step is built: from x32 to x128 the web pulls back to the edge of what we can see. The observable universe shows as a ball, 14.3 Gpc in radius, with nothing round it.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/plans/bar-v3.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | None |
| Actions | `Object` (O): the object tray, a ribbon in groups. `Turn` (T): real time, ×5, ×10, ×25, ×100 |
| Slider | None |
| How to play | Zoom, tilt, L, O, [ ], T |
| Settings | Motion (Lively, Calm), then Quality |
| Dev (`?dev`) | None yet. `?dev` sets `globalThis.deepfield` for checks |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Nothing yet (the taps are step 8) |
| Drag | Tilts the object up to 18 degrees each way; it eases home in about 2 s |
| Keys | `-` and `=` zoom; L glides to the next stop; `[` and `]` step objects; O opens the tray; T steps the turn |
| Wheel, pinch, tilt | One zoom through four stops: long lens, wide, full, x32. Star Chart's followers, magnets and sticky stops. On the cosmic web a second push past x32 goes on to x128 |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Scene |
| Tier | three.js WebGPU (TSL) |
| Libraries | three |
| Importmap | Word for word |
<!-- /gen:stack -->

True 3D with marched volumes and instanced points needs the WebGPU tier; three's WebGL2 backend runs it too.

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `pageReady`, `stage`, `buildSteps`, `reduced`, `whenVisible` |
| `shared/intro.js` | `intro` |
| `shared/detail.js` | `detail` |
<!-- /gen:shared -->

Local copies (drift): `src/backend.ts` from `cauldron/src/backend.ts`; `src/post.ts` from `cauldron/src/scene/post.ts` (bloom from `shared/glow.js`, grade from `shared/grade.js`, film curve from `shared/output.js`); the zoom followers from `starchart/main.js`. See `docs/plans/modularize.md`.

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | 61 | The page |
| `src/main.ts` | 267 | Boot, camera, turn, input |
| `src/objects.ts` | 93 | The three objects' specs and stops |
| `src/backend.ts` | 29 | WebGPU or WebGL2, the start deadline |
| `src/post.ts` | 128 | Bloom, grade, grain, film curve |
| `src/view/view.ts` | 97 | Renderer, camera, frame loop, sleep |
| `src/view/zoom.ts` | 140 | Zoom maths: followers, stops, frames |
| `src/objects/noise.ts` | 74 | The tiling noise bake |
| `src/objects/galaxy.ts` | 167 | The disc galaxy's volume march |
| `src/objects/stars.ts` | 161 | Resolved stars, young clusters, knots |
| `src/objects/web.ts` | 122 | The cosmic web's points and gas |
| `src/objects/edge.ts` | 48 | The observable universe as a ball, past the web's x32 |
| `src/objects/sky.ts` | 58 | The sky: near stars, far galaxies |
| `src/ui/bar.ts` | 51 | The bar and the tray glyphs |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Sky | HDR (half float) | `scene.backgroundNode` (`sky.ts`) | Near stars and far galaxies, hashed on cube faces |
| Galaxy | HDR | `MeshBasicNodeMaterial`, back faces of a box (`galaxy.ts`) | Marches starlight and dust; premultiplied over the sky |
| Stars | HDR | `SpriteNodeMaterial`, additive (`stars.ts`) | Resolved stars, clusters and knots, dimmed by the dust column |
| Web | HDR | Two `SpriteNodeMaterial` sets, additive (`web.ts`) | Gas glow, then galaxy points |
| Edge | HDR | `MeshBasicNodeMaterial`, front faces of a sphere, additive (`edge.ts`) | Past the web's x32: the ball's foam and its limb-bright skin, solved per pixel |
| Bloom | 5 levels down, 4 up | `post.ts` | Threshold 0.55, cap 8 |
| Final | Screen | `RenderPipeline` (`post.ts`) | Bloom at 0.4, vignette, grain, film curve, sRGB, dither |

### Uniforms

| Uniform | Type | Meaning | Range or default |
|---|---|---|---|
| `dustK` | float | Dust opacity per kpc | Milky Way 42, Sombrero 30 |
| `starL` | float | Starlight gain | 1 |
| `knotL` | float | Volume knot gain (the knots now draw as points) | 1 |
| `pat` | float | The arm pattern's angle, in turns | 0 to 1 |
| `tA`, `tB`, `offA`, `offB`, `wA` | float | The two flow phases | Set each frame |
| `exposure` | float | Before the film curve | 1.1 |

## Sound

| | |
|---|---|
| Graph | None |
| Engine | None |
| Voices | None. Muted; no layers until Tom names them |
| Sleep | None |

## Quality and performance

| | |
|---|---|
| Pixel ratio | `detail()`: cap 2, budget 2.2 million pixels |
| Slow-frame step | `detail()` |
| Idle | The loop draws at 60 fps while the zoom, a drag or a tilt moves, else 30. It sleeps 60 s after the last input, the turn easing to a stop over 2 s. A hidden stage stops it |
| Reduced motion | The zoom jumps, the glide and the sway stop |
| Start-up | `buildSteps(6)`: four slices of the noise bake, the galaxies, the shader compile |
| Measured | First frame about 2 to 3 s on Tom's Mac, 2026-12-06. No fps figure yet |

## State and storage

| Key | Holds |
|---|---|
| `stimming.deepfield.object` | The last object |
| `stimming.deepfield.rate` | The turn speed |
| `stimming.deepfield.motion` | Lively or Calm |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js | Library | MIT | `CREDITS.md` |
| Worley noise (Steven Worley, 1996) | Technique | Idea, no licence | None |
| Interleaved gradient noise (Jorge Jimenez, 2014) | Technique | Idea, no licence | None |

## Tests and QA

- `tests/deepfield-zoom.test.mjs`: the followers, the glide, the stops, L, the sticky full view, the web's far limit.
- Check both backends: `?gpu` and `?gl`. The console stays clean.

## Known issues

- No card, rail, clock or article yet: they wait for the kit (`stimming-2gks`).
- No taps yet; Space does nothing.
- Turn shows on the cosmic web, which keeps no time.
- No favicon until the Lab entry (`shared/favicons/deepfield.png` 404s).
- The Sombrero has no guide image yet.

## Legacy build

None. Classic builds are gone (Tom, 2026-11-30).

## History

| | |
|---|---|
| Epic | `stimming-f492` |
| Plans | `docs/plans/deepfield.md` |
| Version | None |
