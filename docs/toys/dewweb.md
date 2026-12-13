# Dew web (`dewweb/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | Dauwweb /ˈdɑuˌʋɛp/ (draft, Tom sets it) |
| Motto | None |
| Shelf | Lab |
| Stage | concept |
| Series | None |
| Accent | `oklch(0.86 0.07 80)` |
| Sound | No |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

One orb web at dawn, every thread beaded with dew. Pluck a thread: the web shakes and heavy drops fall.
The dawn is the clock: the dew grows, then the sun clears the haze and dries the web.

## Rules

- No spider (Tom, 2026-12-13).
- Build in the plan's step order; Tom judges each step (bean `stimming-ndio`).

## Direction

- Near-photo macro with a soft background (Tom, 2026-12-13).
- The dawn moves (Tom, 2026-12-13).

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/plans/bar-v3.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | None |
| Actions | None |
| Slider | None |
| How to play | Empty |
| Settings | Quality and Reset |
| Dev (`?dev`) | None |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | None yet |
| Drag | None yet |
| Keys | None yet |
| Wheel, pinch, tilt | None |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Shader |
| Tier | Raw WebGL2 |
| Libraries | None |
| Importmap | Word for word |
<!-- /gen:stack -->

The picture is a flat plane of silk and drops; raw WebGL2 draws it with no library.

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `pageReady`, `stage` |
| `shared/intro.js` | `intro` |
| `shared/gl.js` | `TRI_VS`, `program`, `linked`, `target`, `free`, `bind`, `tri`, `to`, `onContextLoss` |
| `shared/glow.js` | `bloomChain` |
| `shared/detail.js` | `detail` |
<!-- /gen:shared -->

None.

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | | The page |
| `src/main.ts` | | Boot, bar, resize, draw on demand |
| `src/web.ts` | | The web from a seed: frame, radials, hub, spiral, drops |
| `src/render.ts` | | Raw WebGL2 passes |
| `src/shaders.ts` | | Backdrop, silk, drop and grade shaders |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Backdrop | Half-size target with mips | `BG_FS` | Dawn haze, far grass, far dew discs, two stems; once per size |
| Copy | HDR target | `COPY_FS` | The backdrop at full size |
| Silk | HDR target | `SILK_VS`, `SILK_FS` | Instanced thread pieces, blurred by depth |
| Drops | HDR target | `DROP_VS`, `DROP_FS` | Instanced ball lenses: inverted backdrop, dark rim, glint, caustic; bokeh discs out of focus |
| Bloom | Bloom chain | `shared/glow.js` | Glow round the glints |
| Grade | Screen | `FINAL_FS` | Tone curve, split tone, vignette, grain |

### Uniforms

| Uniform | Type | Meaning | Range or default |
|---|---|---|---|
| `uSun` | vec2 | Sun position, world units | (-1.25, 0.92) |
| `uTilt`, `uFocus` | vec2, float | The web plane's lean and the focus plane | (0.5, 0.12), 0.12 |
| `uCoc` | float | Blur per unit of depth | 0.024 |
| `uLens` | float | Width of the view inside a drop | 0.16 |

## Sound

None yet.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `detail()`; cap 2, budget 3.2 MP |
| Slow-frame step | None yet (no frame loop) |
| Idle | No loop: it draws on load and on resize |
| Reduced motion | No motion yet |
| Start-up | Shell default |
| Measured | Not measured |

## State and storage

None yet.

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| Wikimedia Commons photos of dew on orb webs | Reference only, not shipped | Various | No |

## Tests and QA

None yet.

## Known issues

- Drops in focus are small; their inverted picture and glint are hard to see (`stimming-ndio`).

## Legacy build

None. Classic builds are gone (Tom, 2026-11-30).

## History

| | |
|---|---|
| Epic | `stimming-ndio` |
| Plans | In the bean |
| Version | None |
