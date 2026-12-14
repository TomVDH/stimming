# Comet tail (`comet/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None yet (Tom sets it) |
| Motto | None yet (Tom sets it) |
| Shelf | Lab, tag "Stimmings Lab" |
| Stage | concept |
| Series | None |
| Accent | `oklch(0.74 0.12 230)` |
| Sound | Yes |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

A comet circles a small sun. Its blue gas tail always points straight away from the sun; its white dust tail curves behind on the orbit.
Drag the comet and throw it: one orbit is one life. Near the sun the tails flare; far out they die back to nothing. Too near, the comet breaks up.

## Rules

- The gas tail points straight away from the sun at all times.
- A throw always gives a closed orbit (`capThrow`, `MAX_A`).

## Direction

- Reference: Hale-Bopp, March 1997 (APOD 2005-05-22): straight blue ion tail, curved white dust tail.
- Tom took the opening defaults on 2026-12-13: both tails, break-up near the sun, sound muted by default.

## Controls

<!-- gen:bar -->
Bar: Signal Stim, one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | None |
| Actions | `launch` (Space): a new comet |
| Slider | None |
| How to play | The controls in caps |
| Settings | Quality and Reset |
| Dev (`?dev`) | None |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Grabs the comet; with no comet, makes one under the finger |
| Drag | The comet follows the finger on a spring; release throws it |
| Keys | Up and Down speed the comet up or slow it down; Space launches a new comet |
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

A flat 2D sky of soft points and one sky shader needs no scene graph (`docs/stack.md`).

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `whenVisible`, `pageReady`, `stage`, `reduced`, `onReducedChange`, `audioKit`, `sound`, `pixelRatio`, `onQuality`, `quality` |
| `shared/intro.js` | `intro` |
| `shared/gl.js` | `TRI_VS`, `program`, `linked`, `target`, `free`, `bind`, `tri`, `onContextLoss` |
| `shared/glow.js` | `bloomChain` |
<!-- /gen:shared -->

None.

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | | The page |
| `src/main.ts` | | Bar, pointer, keys, frame loop, boot |
| `src/sim.ts` | | Kepler orbit, dust and gas particles, break-up |
| `src/render.ts` | | Sky, points, bloom, tone |
| `src/sound.ts` | | Wind near the sun, break-up thump |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Fade | Tail float (ping-pong) | `FADE_FS` | Last tail frame, faded over 0.07 s |
| Streaks | Tail float, additive | `PT_VS` / `PT_FS` | One instanced quad per particle, along its motion |
| Sky | HDR float | `SKY_FS` | Stars, the sun (granules, spots, corona streamers), each coma (hood, jets, nucleus) |
| Bloom | Half size chain | `bloomChain` | Glow from the sky only; the streaks stay crisp |
| Final | Screen | `FINAL_FS` | Sky, tail and bloom; tone curve, sRGB, dither |

### Uniforms

None tuned by hand yet.

## Sound

| | |
|---|---|
| Graph | `audioKit()` |
| Engine | Raw Web Audio |
| Voices | Wind: band-passed noise, louder and higher with activity and speed. Break-up: a falling sine thump and a noise crackle |
| Sleep | The kit suspends 2.6 s after the loop stops |

## Quality and performance

| | |
|---|---|
| Pixel ratio | `pixelRatio`; GPU safety: pixel ratio 1 and 0.45 MP, and at most 6000 streaks, until 90 clean frames |
| Slow-frame step | None |
| Idle | Drifts at 30 fps; asleep 60 s after the last input, eased over 2 s |
| Reduced motion | The sky moves only for 3 s after input |
| Start-up | Three seconds of sky run before the first frame; shell default steps |
| Measured | Not yet |

## State and storage

| Key | Holds |
|---|---|
| `stimming.comet.sound` | Sound on or off |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| APOD 2005-05-22, Hale-Bopp (photo by John Gleason) | Reference photo, not shipped | Not used in the page | No |

## Tests and QA

None yet. `?qa` exposes `__comet` (`comets`, `particles`, `busy`, `run(sec)`).

## Known issues

- No favicon, icon or still yet: Tom runs those tools.
- Not yet checked at 812 x 375, or in reduced motion.
- A lost context shows the fail line; the page does not retry by itself.

## Legacy build

None. Classic builds are gone (Tom, 2026-11-30).

## History

| | |
|---|---|
| Epic | `stimming-xs91` |
| Plans | The plan lives in the bean |
| Version | None |
