# Heat putty (`putty/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | Warme plasticine /ˈʋɑrmə plɑstiˈsinə/ |
| Motto | Leave a handprint. Take no responsibility. / Warme handen, slechte ideeën |
| Shelf | Main, number 18 |
| Stage | None |
| Series | Goo |
| Accent | `linear-gradient(100deg, oklch(0.76 0.17 300), oklch(0.84 0.17 45))` |
| Sound | No in `toys.json`; gestures start optional synthesized sound |
| Legacy build | No |
| Signed off | No |
<!-- /gen:identity -->

## Idea

A bar of thermochromic putty smears, dents and warms under a finger. Its dye clears from one of twelve cold colours to a hot pigment, then returns as the putty cools.
A drag leaves a warm groove. Holding still presses a handprint; twelve putty colours and Clear change the material.

## Rules

- Preserve the heat, thickness and velocity simulation and its fixed 60 Hz step.
- Keep the toy in one `src/main.ts`; the GLSL remains inline beside its uniforms.
- A shared noise-module adoption requires a separate same-frame check.

## Direction

One matte slab sits on a dark table with a hard offset shadow. A rounded, hand-rolled lip, fine grain, a satin sheen, subsurface colour and thumb-sized dents sell the material without a scene or props.
The warm trail leads the eye. Ambient motion stops once the slab is cold.

## Controls

<!-- gen:bar -->
Bar: v3 (`src/main.ts:38`).

| Slot | Holds |
|---|---|
| Top left (choice) | `Putty`: Violet, Teal, Noir, Cobalt, Crimson, Forest, Magenta, Navy, Plum, Moss, Ink, Brick; keys 1 to 9 and 0 pick the first ten |
| Bottom left (actions) | Type tray (T): Thermal, Glitter, Magnetic, Glow, Clear flakes; Tool tray (O): Finger, Hairdryer, Ice pack, Magnet (moves magnetic putty), Stretch (tears thin putty), Fold; Clear (C) |
| Bottom right (slider) | None |
| Key strip | drag smear the putty; hold press a handprint; 1-0 change the putty; C clear the putty |
| How to play (`help`) | Smear the putty; Press a dent; Poke a hole; Press a handprint; Change the putty; Pick a type; Pick a tool; Clear the putty |
| Settings | Putty and Quality; Clear is an action |
| Dev (`?dev`) | None |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Presses a dent and warms the contact |
| Drag | Smears thickness and velocity, heats the trail and opens the rub sound |
| Hold | After 450 ms, presses and warms a handprint |
| Double-click or double-tap | Pokes a hole with a raised collar |
| Fold tool drag | Folds the grabbed side over a crease |
| Keys | 1 to 9 and 0 select the first ten palettes; T type; O tool; C kneads a fresh cold slab |
| Wheel, pinch, tilt | None |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Shader |
| Tier | Raw WebGL2 |
| Libraries | Tone.js 15.0.4 through `audioKit()`; culori 4.0.1 through `shared/stim.js` |
| Importmap | Word for word |
<!-- /gen:stack -->

A flat per-pixel material and a small ping-pong simulation need raw WebGL2, not a three.js scene.

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `audioKit`, `whenVisible`, `reduced`, `fitCanvas`, `linFit`, `onQuality`, `stage`, `pageReady` |
| `shared/intro.js` | `intro` |
<!-- /gen:shared -->

`LIB` keeps the toy's `hash` and `vnoise` GLSL. `docs/plans/modularize.md` lists `shared/noise.js` for later adoption; the TypeScript port leaves the shader unchanged.

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | 63 | Page, stage, importmap and bundle entry |
| `src/main.ts` | 619 | Bar, GLSL, simulation, input, sound and frame loop in strict TypeScript |
| `tsconfig.json` | 12 | The toy's strict TypeScript project |
<!-- /gen:files -->

## Render pipeline

The two state targets store heat in R, thickness in G and velocity in BA. One unit of thickness is 22 CSS pixels.

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Fresh slab | One state target | `INIT` | Seeds a cold slab 1.7 units thick, faintly uneven |
| Resize copy | The first new state target | `COPY` | Stretches the previous slab onto a new grid |
| Simulation | Alternating state targets | `SIM` | Up to eight substeps advect, cool, slump, smear and press the slab |
| Fold | The other state target | `FOLD` | Flips the grabbed flap over the crease; bare table stays |
| View | Screen | `VIEW` | Shades the table, contact and offset shadows, the hand-rolled outline, the quarter-round lip, mottled thermochromic pigment, grain and satin sheen |

### Uniforms

`SIM`:

| Uniform | Type | Meaning | Range or default |
|---|---|---|---|
| `uState` | `sampler2D` | Previous heat, thickness and velocity | Current flip target |
| `uTexel` | `vec2` | State-grid texel size | `1 / GW`, `1 / GH` |
| `uAspect` | `float` | Slab width in slab units | `GW / GH` |
| `uDt` | `float` | Substep duration | `1 / (60 * n)` |
| `uCool` | `float` | Cooling multiplier | 1, or 8 during reduced-motion cooling |
| `uYield` | `float` | Slump threshold | `0.03 * texCss` |
| `uDiff` | `float` | Heat diffusion | At most 0.2 |
| `uSeg`, `uVel`, `uFinger` | `vec4`, `vec2`, `vec2` | Finger path, velocity, radius and pressure | Per substep and pointer |
| `uHand` | `vec4` | Hand centre, size and pressure | After a 450 ms hold |

`VIEW`:

| Uniform | Type | Meaning | Range or default |
|---|---|---|---|
| `uState`, `uTexel` | `sampler2D`, `vec2` | Current simulation and its texel size | Current flip target |
| `uSlab`, `uRad`, `uBevel` | `vec4`, `float`, `float` | Device-pixel slab bounds, corner radius and lip width | From `fit()`; 22 and 24 CSS px |
| `uShadow` | `vec2` | Hard shadow offset | `(10, -13)` scaled by DPR |
| `uT0` | `float` | Heat threshold | 0.45 |
| `uTool` | `float` | Tool: finger, hairdryer, ice pack, magnet, stretch, fold | 0 to 5 |
| `uPoke` | `vec3` | Hole centre and radius, one substep | On double tap |
| `uTip` | `vec4` | Tool ring centre, reach and kind (view) | Held only |
| `uType` | `float` | Putty type: thermal, glitter, magnetic, glow, clear | 0 to 4 |
| `uTexCss`, `uHeight` | `float`, `float` | Texel size in CSS pixels and relief scale | Grid dependent; 22 |
| `uCold`, `uHot`, `uTable`, `uShade` | `vec3` | Linear palette colours | Selected putty |

## Sound

| | |
|---|---|
| Graph | `audioKit({ gain: 0.45, noiseSeconds: 0 })`, with Tone on the kit context |
| Engine | Tone.js 15.0.4 |
| Voices | Press: filtered white-noise squish. Handprint: pink-noise squelch and membrane thump. Drag: filtered noise rub bed |
| Sleep | `kit.rest()` when the frame loop stops |

## Quality and performance

| | |
|---|---|
| Pixel ratio | `fitCanvas(canvas, { budget: 2.2e6 })`; follows site Quality |
| Slow-frame step | None |
| Idle | Stops when not held, the quiet threshold has passed and heat is below the dye threshold |
| Reduced motion | Cooling runs eight times faster; direct dragging still works |
| Start-up | `libs`, `build`, `first-frame`; intro waits for `pageReady()` |
| Measured | Not measured |

## State and storage

| Key | Holds |
|---|---|
| `stimming.putty.putty` | Selected putty index |
| `stimming.putty.type` | Selected putty type |
| `stimming.quality` | Site-wide graphics quality |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| Tone.js 15.0.4 | Audio library | MIT | No |
| culori 4.0.1 | Colour conversion through `shared/stim.js` | MIT | No |

## Tests and QA

No test file in `tests/`.
Run `npm run build`, then `npm run check`. Compare simulation frames, palettes, sound and console in the in-app pane.
The TypeScript port's frame comparison remains open in `stimming-raux`.

## Known issues

- Frame and console comparison for the TypeScript port is open: `stimming-raux`.

## Legacy build

None.

## History

| | |
|---|---|
| Epic | `stimming-3s8z` (code health) |
| Port | `stimming-raux` |
| Plans | `docs/plans/ports.md`, `docs/plans/modularize.md` |
| Version | 1.5 in `toys.json` |
