# Bubble ice (`bubbleice/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | Bellenijs /ˈbɛlənˌɛis/ (draft) |
| Motto | None yet (Tom sets it) |
| Shelf | Lab, tag "Stimmings Lab" |
| Stage | Concept |
| Series | None |
| Accent | `oklch(0.86 0.06 215)` |
| Sound | Yes |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

Idea 350, bean `stimming-n6cq`. Clear lake ice at dusk. Gas from the lake bed rises, flattens under the ice and freezes in. The next bubble stops below it, so each stack is a record of one winter.
A hold makes the night colder and the ice grows fast. A tap cracks the ice with a boom.

## Rules

- One winter: the ice grows from 0.05 m to 0.9 m as the root of time, over 150 s.
- The cold (hold) makes the winter six times faster. A held cold also cracks the lake by itself.
- A disc above the ice front is frozen. The next disc in a stack is a gas pocket under the front; it swells as the front comes down.
- Six cracks at most stay on the ice. Reset starts a new winter and clears them.

## Direction

Tom, 2026-12-13: a slanted view from above; one winter builds the stacks; no methane flame yet.

- Look redo after Tom's "pretty badly made" (2026-12-13): built from the Abraham Lake photo. A standing eye, low across the ice; a far shore.
- Shallow bubbles are crisp white lobed coins; deep ones blur into pale halos. Fine specks; deep pale sheets.
- Old cracks are straight Voronoi edges. Snow lies in hard-edged patches. Tap cracks are white lines with a faint sheet.
- References: Abraham Lake bubble ice photos (Wikimedia Commons, Joli Rumi, CC BY-SA 4.0), look only. NASA Earthdata "Leaking lakes" for the bubble types.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/reference/bar.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | None |
| Actions | `Freeze` (Space, hold): the night turns colder |
| Slider | None |
| How to play | The controls in caps |
| Settings | Quality and Reset |
| Dev (`?dev`) | None |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Cracks the ice where it lands |
| Hold | Makes the night colder |
| Drag | Tilts the view |
| Keys | Space (hold): colder |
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

One full-screen pass of per-pixel ray maths: no scene, so no library.

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `whenVisible`, `pageReady`, `stage`, `reduced`, `onReducedChange`, `audioKit`, `sound` |
| `shared/intro.js` | `intro` |
| `shared/gl.js` | `TRI_VS`, `program`, `linked`, `tri`, `onContextLoss` |
| `shared/detail.js` | `detail` |
<!-- /gen:shared -->

Local copy: the crack voice in `src/sound.ts` comes from `icebreach/sound.js`.

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | | The page |
| `src/main.ts` | | Bar, camera, winter clock, cracks, frame loop, gestures |
| `src/shaders.ts` | | The ice pass |
| `src/sound.ts` | | Crack, song and boom |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Ice | Canvas | `ICE_FS` | Sky and reflection; refracts into the slab; walks the stack cells; discs, pockets, cracks; snow; haze; tone |

### Uniforms

| Uniform | Type | Meaning | Range or default |
|---|---|---|---|
| `uIce` | float | The ice front, metres | 0.05 to 0.9 |
| `uThick` | float | The deepest a stack goes | 0.9 |
| `uSeg`, `uSegI` | vec4[48] | Crack legs: ends; age, depth cut, seed | |
| `uSun` | vec3 | The low sun | 4 degrees up |

## Sound

| | |
|---|---|
| Graph | `audioKit()` |
| Engine | Raw Web Audio |
| Voices | Crack: a tick, a falling chirp, a far echo, a low boom; thick ice sounds lower and longer |
| Sleep | After the last crack voice ends |

## Quality and performance

| | |
|---|---|
| Pixel ratio | `detail()`, cap 1, budget 0.45 Mpx (GPU safety, Tom, 2026-12-13); a lost context shows the fail line, no retry |
| Slow-frame step | `detail()`, one rung |
| Idle | The loop stops after 60 s with no input, or when the winter ends |
| Reduced motion | The ice grows only under the cold |
| Start-up | Shell default |
| Measured | None yet |

## State and storage

| Key | Holds |
|---|---|
| `stimming.bubbleice.sound` | Sound on or off |
| `stimming.bubbleice.season` | The winter's progress, 0 to 1 |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| Abraham Lake photos, Joli Rumi (Wikimedia Commons) | Look reference, not shipped | CC BY-SA 4.0 | No |

## Tests and QA

Checked in the in-app pane at 1280 px: the winter, the hold, taps, a clean console apart from the missing favicon. Not checked yet: phones, hidden tab, sound by ear.

## Known issues

- No icon, emblem or favicon yet.
- The sound is not heard by Tom yet.

## Legacy build

None. Classic builds are gone (Tom, 2026-11-30).

## History

| | |
|---|---|
| Epic | `stimming-n6cq` |
| Plans | In the bean |
| Version | None |
