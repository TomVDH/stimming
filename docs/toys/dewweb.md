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
| Sound | Yes (muted by default) |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

One orb web at dawn, every thread beaded with dew. Pluck a thread: the web rings and heavy drops fall.
A falling drop takes up each drop it hits, so one pluck clears a streak of bare silk.
The dawn is the clock (150 s awake): the dew grows, then the sun clears the haze and dries the web in patches. Then first light returns and new beads form.

## Rules

- No spider (Tom, 2026-12-13).
- Build in the plan's step order; Tom judges each step (bean `stimming-ndio`).

## Direction

- Near-photo macro with a soft background (Tom, 2026-12-13).
- The dawn moves (Tom, 2026-12-13).

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/reference/bar.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | None |
| Actions | `Pluck` (Space): pluck a thread near the middle |
| Slider | None |
| How to play | Click, drag, Space |
| Settings | Quality and Reset |
| Dev (`?dev`) | Dawn (scrubs the clock), Hold dawn |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Pull the nearest silk across its line; it snaps back and rings |
| Drag | Hold the silk on the finger; past 0.16 world units it slips off |
| Keys | Space plucks; R resets (shell) |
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
| `shared/gl.js` | `TRI_VS`, `program`, `linked`, `target`, `free`, `bind`, `tri`, `to` |
| `shared/glow.js` | `bloomChain` |
| `shared/detail.js` | `detail` |
<!-- /gen:shared -->

None.

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | | The page |
| `src/main.ts` | | Boot, bar, pointer, frame loop |
| `src/web.ts` | | The web from a seed: a seven-sided frame tethered to branches, a high hub, 32 radials with forks, a fine spiral with turnbacks below; small dense beads |
| `src/sim.ts` | | Verlet silk, shed drops, falling drops and their hits, dew growth and drying |
| `src/dawn.ts` | | The dawn clock: the sun's climb and place, when each drop dries |
| `src/sound.ts` | | Pluck and plink voices |
| `src/render.ts` | | Raw WebGL2 passes |
| `src/shaders.ts` | | Backdrop, silk, drop and grade shaders |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Backdrop | Half-size target with mips | `BG_FS` | Dawn haze, far grass, far dew discs, the bark branches the web hangs from; once per size |
| Copy | HDR target | `COPY_FS` | The backdrop at full size |
| Silk | HDR target | `SILK_VS`, `SILK_FS` | Instanced thread pieces, blurred by depth |
| Drops | HDR target | `DROP_VS`, `DROP_FS` | Instanced ball lenses: inverted backdrop, dark rim, glint, caustic; bokeh discs out of focus |
| Bloom | Bloom chain | `shared/glow.js` | Glow round the glints |
| Grade | Screen | `FINAL_FS` | Tone curve, split tone, vignette, grain |

### Uniforms

| Uniform | Type | Meaning | Range or default |
|---|---|---|---|
| `uSun` | vec2 | Sun position, world units | From `sunAt(u)` |
| `uSunK`, `uDay` | float | The sun's strength; the day's light | 0.45 to 1.45; 0 to 1 |
| `uTilt`, `uFocus` | vec2, float | The web plane's lean and the focus plane | (0.5, 0.12), 0.12 |
| `uCoc` | float | Blur per unit of depth | 0.012 |
| `uLens` | float | Width of the view inside a drop | 0.16 |

## Sound

| | |
|---|---|
| Graph | `audioKit()` |
| Engine | Raw Web Audio |
| Voices | Pluck: Karplus-Strong string, soft noise burst, minor pentatonic from A2; long silk low. Plink: a sine bubble with a falling pitch on each drop hit; bigger drops lower |
| Sleep | 2 s after the last voice; a hidden tab cuts every voice |

## Quality and performance

| | |
|---|---|
| Pixel ratio | The first frame draws at 0.45 MP, ratio 1 at most; after one clean frame, `detail()` with cap 2, budget 3.2 MP |
| Lost context | Stays lost: no restore, the fail line shows; a reload starts again |
| Slow-frame step | `detail()` |
| Idle | Full rate while silk moves; 30 fps for the dawn; asleep 60 s after input, eased over 2 s |
| Reduced motion | The dawn holds at 0.3; plucks pull half as far; drops hold on harder |
| Start-up | Shell default |
| Measured | Not measured |

## State and storage

| Key | Holds |
|---|---|
| `stimming.dewweb.sound` | Sound on or off |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| Wikimedia Commons photos of dew on orb webs | Reference only, not shipped | Various | No |
| Karplus-Strong plucked string (1983), after String harp's voice | Technique | Public | No |

## Tests and QA

None yet.

## Known issues

- Drops in focus are small; their inverted picture and glint are hard to see (`stimming-ndio`).
- One pull can clear over 150 drops (`stimming-ndio`).
- The light changes little between first light and mid-dawn (`stimming-ndio`).

## Legacy build

None. Classic builds are gone (Tom, 2026-11-30).

## History

| | |
|---|---|
| Epic | `stimming-ndio` |
| Plans | In the bean |
| Version | None |
