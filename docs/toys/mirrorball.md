# Mirror ball (`mirrorball/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | Discobal /ˈdɪskoːbɑl/ (draft for Tom) |
| Motto | None |
| Shelf | Lab |
| Stage | concept |
| Series | None |
| Accent | `oklch(0.88 0.03 250)` |
| Sound | No |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

A mirror ball turns in a dark, hazy room. One pin spot hits it; every tile throws a beam through the haze and a soft spot on the walls.
The motor sets the clock. A drag spins the ball faster; a hold cuts the light, and the release snaps it back on.

## Rules

- Spots and beams come from the same tile maths, so they always agree.
- Write vector constructors with float literals only: `vec3(x, 0.0, 0.0)`. ANGLE on D3D11 emits an ambiguous overload for `vec3(x, 0, 0)`, and the draw loses the context.
- Bound the heavy loops by int uniforms (`uSteps`, `uReach`).
- Start any cost raise small: the in-app pane blocks WebGL after repeated context losses.

## Direction

Tom, 2026-12-13: the spin and blackout idea, a bare dark box, white light only, a faint motor hum muted by default.
Practical light only: the ball's glints and the lamp lens are the only bright things.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/reference/bar.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | None |
| Actions | None |
| Slider | Haze: how thick the haze is |
| How to play | The controls in caps |
| Settings | Motor, then Quality and Reset |
| Dev (`?dev`) | None |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Nothing |
| Drag | Sideways: spins the ball; it eases back to the motor's speed |
| Hold | Cuts the light; the release switches it back on with a short flash |
| Keys | Space holds the light off; ← → spin the ball |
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

One fixed camera and per-pixel maths need no scene graph (`docs/stack.md`).

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `whenVisible`, `fitCanvas`, `onQuality`, `reduced`, `stage` |
| `shared/intro.js` | `intro` |
| `shared/gl.js` | `TRI_VS`, `program`, `linked`, `tri`, `onContextLoss` |
| `shared/smoke.js` | `SMOKE`, `smConsts` |
<!-- /gen:shared -->

None.

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | | The page |
| `src/main.ts` | | Bar, shader, loop, input |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Room | Screen | `FS` in `src/main.ts` | Room box, ball, lamp, rod; spots on the walls; a haze march for the beams and the lamp cone |

### Uniforms

| Uniform | Type | Meaning | Range or default |
|---|---|---|---|
| `uAng` | float | The ball's turn about the vertical | radians |
| `uLight` | float | The lamp, with the release flash on top | 0 to 1.7 |
| `uHaze` | float | Haze density per metre | 0.02 to 0.18 |
| `uSteps` | float | Haze march steps | 24, 16 when slow |

## Sound

None yet. A muted motor hum is planned.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `fitCanvas`, maxDpr 1, budget 0.45 MP |
| Slow-frame step | Own watch (rule): one step to Low |
| Idle | After 60 s the motor winds down over 2 s; the loop stops |
| Reduced motion | No motor; drags spin at half strength; no flash |
| Start-up | Shell default |
| Measured | Not yet |

## State and storage

| Key | Holds |
|---|---|
| `stimming.mirrorball.motor` | Motor speed |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| "Disco Ball Club 64 Dresden", flumea, Wikimedia Commons | Reference photo, not shipped | CC BY 2.0 | No |

## Tests and QA

None yet.

## Known issues

- Sound: the motor hum is not built yet; `sound` stays false.

## Legacy build

None.

## History

| | |
|---|---|
| Epic | `stimming-cj73` |
| Plans | The plan is in the bean |
| Version | None |
