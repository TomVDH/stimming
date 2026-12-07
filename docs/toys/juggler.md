# Juggler (`juggler/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None |
| Motto | None |
| Shelf | Lab, Slate |
| Stage | None |
| Series | None |
| Accent | `oklch(0.78 0.13 95)` |
| Sound | No |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

Two wooden hands juggle in front of a stage curtain. Add balls to the pattern until it breaks.
Idea 302.

## Rules

- No sound until Tom names each layer.
- The pattern is pure maths in `src/pattern.ts`; the scene only reads it.

## Direction

- Two wooden hands, like an artist's mannequin, in front of a stage curtain. One spotlight (`docs/plans/band8-interactive.md`, section 5).

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/plans/bar-v3.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | None |
| Actions | `Reset` (R): three balls at the start height |
| Slider | None |
| How to play | Tap adds a ball; drag up or down for the throw height; Space adds a ball; arrows set the height; R goes back to three |
| Settings | Quality and Reset |
| Dev (`?dev`) | Light: spotlight, room fill. Picture: exposure. Camera: lens, eye height, fit width, look below, head room |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Adds a ball, up to 12 |
| Drag | Up throws higher, down throws lower: 0.2 to 3 m |
| Keys | Space or Enter: add a ball. Up and down arrows: height. R: reset |
| Wheel, pinch, tilt | None |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Scene |
| Tier | three.js |
| Libraries | three; addon `RoundedBoxGeometry` |
| Importmap | Word for word |
<!-- /gen:stack -->

Lit hands, balls and shadows in depth need real 3D shading (`docs/stack.md`).

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `stage`, `pageReady`, `whenVisible`, `onReducedChange`, `reduced`, `pixelRatio`, `onQuality` |
| `shared/intro.js` | `intro` |
<!-- /gen:shared -->

None copied.

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | | The page |
| `src/main.ts` | | Boot |
| `src/setup.ts`, `src/state.ts` | | Renderer, intro, the one sim |
| `src/pattern.ts` | | Beats, throws, catches, hand paths and the break; pure |
| `src/drop.ts` | | Loose balls: fall, bounce, roll, knock; pure |
| `src/input.ts` | | Tap, drag and keys |
| `src/scene/world.ts` | | Scene, camera, spotlight, curtain, boards |
| `src/scene/hands.ts` | | The two wooden hands and forearms |
| `src/scene/balls.ts` | | The ball meshes |
| `src/view.ts`, `src/loop.ts` | | Camera framing and frame loop |
| `src/ui/bar.ts` | | The bar spec |
<!-- /gen:files -->

## The pattern

- Shannon's rule: (F + D) · H = (V + D) · N, with H = 2. D is 0.28 s. F = 2 √(2h / g).
- The hands alternate beats. A ball thrown with N balls lands N beats later: odd N crosses (cascade), even N returns (fountain).
- An empty hand needs V of 0.12 s. Needed height: 3 balls 0.13 m, 5 balls 0.64 m, 7 balls 1.54 m. The start height 0.7 m holds five.
- Under the needed height the pattern holds 0.9 s, then breaks. A drag up in that time saves it.
- Throw error spreads by 0.017 h² m. A landing more than 0.16 m off is a drop.
- After a break the balls lie loose for 3.5 s. Three balls then come back; the height stays.

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Shadow | 2048 px depth map | `MeshDepthMaterial` | The spotlight's shadows |
| Scene | Screen | `MeshStandardMaterial` | Curtain, boards, hands, balls; ACES tone map |

### Uniforms

None.

## Sound

None yet. Each layer waits for Tom.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `pixelRatio()` |
| Slow-frame step | None yet (step 4) |
| Idle | 60 s after the last input the pattern eases to a stop over 2 s; the loop stops |
| Reduced motion | The hands stop 8 s after the last input |
| Start-up | Shell default |
| Measured | Not yet |

## State and storage

| Key | Holds |
|---|---|
| `stimming.juggler.*` | Dev rows that persist |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js 0.170 | Library | MIT | `CREDITS.md` |
| Claude Shannon's juggling theorem | Technique | Mathematics | This doc |

## Tests and QA

`tests/juggler-pattern.test.mjs`: the needed heights, the cascade, the break and the restart.

## Known issues

- No favicon yet: `shared/favicons/juggler.png` gives a 404 (`tools/favicons.mjs`, Tom runs it).

## Legacy build

None.

## History

| | |
|---|---|
| Epic | `stimming-p0bu` |
| Plans | `docs/plans/band8-interactive.md`, section 5 |
| Version | None |
