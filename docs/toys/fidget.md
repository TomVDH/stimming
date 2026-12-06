# Fidget board (`fidget/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | Prutsbord /ˈprʏtsˌbɔrt/ |
| Motto | A meeting could have been an email. This helps. / Uw handen waren toch al bezig |
| Shelf | Main, number 3 |
| Stage | None |
| Series | Poke & pop |
| Accent | `oklch(0.83 0.17 62)` |
| Sound | No in `toys.json`; controls synthesise sound on input |
| Legacy build | No |
| Signed off | No |
<!-- /gen:identity -->

## Idea

A desk board with a large detent dial, three switches, a joystick, four keys and a slider. Each control has its own travel, detents, spring response and synthesised sound; the joystick moves the shared light.
A click on the joystick or S shuffles the controls in an outward wave. R resets them from left to right.

## Rules

- Keep one control per part module and preserve its gesture, motion and sound.
- The visible board mounts only `dial`, `tog`, `joy`, `keys` and `fader` (`src/main.ts:51`). Adding a control is a separate visible change.
- Preserve dynamic part loading through `src/parts/index.ts`.
- A still board does no per-frame work. Use `wake()` and `busy()` from `src/kit.ts`.

## Direction

Five tactile controls sit directly on a dark board, lit from the top left. Soft SVG materials, small contact shadows and mechanical motion carry the look; there are no panels or external textures.
The large dial leads. A narrow stage stacks it above the switch, joystick, key and slider cluster.

## Controls

<!-- gen:bar -->
Bar: v3 (`src/main.ts:12`).

| Slot | Holds |
|---|---|
| Top left (choice) | None |
| Bottom left (actions) | Shuffle (S) (Tom, 2026-12-05) |
| Bottom right (slider) | None |
| Key strip | drag turn the dial; click flip a switch; click joystick shuffle the board; S shuffle the board |
| How to play (`help`) | Turn or spin the dial; flip a switch; move the joystick; click it to shuffle; press or lock a key; move the slider; Tab selects; S shuffles; R resets |
| Settings | Reset; the shell's Quality row |
| Dev (`?dev`) | None |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Turns a dial detent, flips a switch, presses a key or moves the slider to a notch. A joystick click shuffles the board |
| Drag | Turns the dial, moves the joystick and shared light, moves a switch or the slider |
| Keys | Arrows and Space operate the focused control; Tab selects; S shuffles; R resets |
| Wheel, pinch, tilt | None |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Sketch |
| Tier | DOM/SVG |
| Libraries | None from an importmap; the page preloads culori for `shared/stim.js` |
| Importmap | None |
<!-- /gen:stack -->

DOM/SVG fits independent tactile controls: each part owns accessible DOM hit targets and resolution-independent SVG shapes, with no canvas render passes.

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `stage`, `pageReady`, `sound`, `audioKit` |
| `shared/intro.js` | `intro` |
<!-- /gen:shared -->

`src/kit.ts` keeps the toy's OKLCH conversion and gamut loop. `docs/plans/modularize.md` lists `oklchLinear` for a later behaviour-checked adoption; this TypeScript port does not adopt it.

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | 126 | Board markup, responsive grid, control CSS and the bundle entry |
| `tsconfig.json` | 12 | The toy's strict TypeScript project |
| `src/main.ts` | 98 | Shell, mounting, sweeps and board keys |
| `src/kit.ts` | 501 | Shared SVG, physics, board state and sound kit |
| `src/parts/index.ts` | 66 | Dynamic registry for all 51 controls |
| `src/parts/abacus.ts` | 183 | Abacus |
| `src/parts/arcade.ts` | 112 | Arcade button |
| `src/parts/bell.ts` | 114 | Bell |
| `src/parts/bellows.ts` | 214 | Bellows |
| `src/parts/blinds.ts` | 221 | Blinds |
| `src/parts/bolt.ts` | 184 | Bolt |
| `src/parts/bubbles.ts` | 179 | Bubble row |
| `src/parts/car.ts` | 287 | Car control |
| `src/parts/chain.ts` | 164 | Pull chain |
| `src/parts/counter.ts` | 190 | Counter |
| `src/parts/crank.ts` | 237 | Hand crank |
| `src/parts/dial.ts` | 228 | Detent dial, mounted |
| `src/parts/doorstop.ts` | 153 | Doorstop |
| `src/parts/dpad.ts` | 148 | Direction pad |
| `src/parts/duck.ts` | 163 | Rubber duck |
| `src/parts/fader.ts` | 134 | Slider, mounted |
| `src/parts/hourglass.ts` | 172 | Hourglass |
| `src/parts/joy.ts` | 152 | Joystick and shared light, mounted |
| `src/parts/key.ts` | 166 | Single key |
| `src/parts/keys.ts` | 115 | Four-key row, mounted |
| `src/parts/knobs.ts` | 155 | Knob cluster |
| `src/parts/level.ts` | 201 | Spirit level |
| `src/parts/marble.ts` | 233 | Marble run |
| `src/parts/metronome.ts` | 247 | Metronome |
| `src/parts/newton.ts` | 225 | Newton's cradle |
| `src/parts/phone.ts` | 242 | Phone dial |
| `src/parts/piano.ts` | 179 | Toy piano |
| `src/parts/pinwheel.ts` | 186 | Pinwheel |
| `src/parts/popup.ts` | 237 | Jack-in-the-box |
| `src/parts/radio.ts` | 158 | Radio |
| `src/parts/rock.ts` | 88 | Rocker switch |
| `src/parts/ruler.ts` | 218 | Ruler |
| `src/parts/safe.ts` | 149 | Safety switch |
| `src/parts/selector.ts` | 161 | Selector |
| `src/parts/sketch.ts` | 284 | Sketch screen |
| `src/parts/slide.ts` | 132 | Slide control |
| `src/parts/slinky.ts` | 214 | Slinky |
| `src/parts/spinner.ts` | 191 | Spinner |
| `src/parts/squish.ts` | 138 | Squish control |
| `src/parts/stopwatch.ts` | 220 | Stopwatch |
| `src/parts/string.ts` | 204 | String |
| `src/parts/switchbank.ts` | 123 | Switch bank |
| `src/parts/tape.ts` | 217 | Tape control |
| `src/parts/timer.ts` | 208 | Timer |
| `src/parts/toaster.ts` | 215 | Toaster |
| `src/parts/tog.ts` | 106 | Three toggles, mounted |
| `src/parts/trackball.ts` | 205 | Trackball |
| `src/parts/tumblers.ts` | 260 | Combination tumblers |
| `src/parts/wheel.ts` | 143 | Thumb wheel |
| `src/parts/xylo.ts` | 174 | Xylophone |
| `src/parts/yoyo.ts` | 191 | Yo-yo |
| `src/README.md` | 23 | Source layout and module rules |
<!-- /gen:files -->

## Render pipeline

There are no GPU passes. Each part builds SVG once, then `kit.ts` steps every awake body at up to 120 Hz and calls its `draw()` once per animation frame.

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Body update | DOM/SVG | Shared SVG gradients and material ramps | Updates springs and motion state, then writes only changed SVG attributes |
| Shared light | SVG gradients and shadows | `shine()` in `src/kit.ts` | Joystick position moves highlights, rims and contact shadows |

### Uniforms

None.

## Sound

| | |
|---|---|
| Graph | `audioKit({ gain: 0.6, noiseSeconds: 0.5, sleepMs: 2000 })` |
| Engine | Raw Web Audio |
| Voices | Shared filtered noise, rings, rises and motion drones; each part adds its own mechanical voices |
| Sleep | `kit.rest()` when the frame loop and drones stop; visibility loss hushes drones |

## Quality and performance

| | |
|---|---|
| Pixel ratio | Not applicable: DOM and SVG |
| Slow-frame step | None |
| Idle | The single requestAnimationFrame loop stops when no body is busy |
| Reduced motion | Springs snap to their targets; parts replace spins, shakes and other continuous gestures with fixed steps |
| Start-up | The intro waits for `pageReady()`; stages mark libraries, build and first frame |
| Measured | Not measured |

## State and storage

| Key | Holds |
|---|---|
| None | The toy keeps no local settings |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| None beyond the shared shell | | | |

## Tests and QA

No test file in `tests/`.
Run `npm run build`, then `npm run check`. Compare the old and new board frames and console in the in-app pane after a port.
The TypeScript port's frame comparison remains open in `stimming-tla0`.

## Known issues

- Frame and console comparison for the TypeScript port is open: `stimming-tla0`.

## Legacy build

None.

## History

| | |
|---|---|
| Epic | `stimming-3s8z` (code health) |
| Port | `stimming-tla0` (all 53 modules moved to strict TypeScript) |
| Plans | `docs/plans/modularize.md` |
| Version | 1.5 in `toys.json` |
