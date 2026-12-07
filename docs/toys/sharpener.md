# Pencil sharpener (`sharpener/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None |
| Motto | None |
| Shelf | Slate |
| Stage | None |
| Series | None |
| Accent | `oklch(0.85 0.15 95)` |
| Sound | No |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

A small metal sharpener on a closed book, with a painted pencil in it.
A circle drag turns the pencil and one shaving screws out of the blade.
A slow, even hand makes it long. A jerk or a rush breaks it.

## Rules

- A circle drag turns the pencil wherever the circle is.
- Either way round cuts. The other way, mid curl, cuts nothing.
- The curl breaks on speed only: too fast, or a sudden leap.
- A sharp point drops the whole curl and a fresh pencil comes in.

## Direction

- A desk close up, one warm lamp, no neon.
- Step 1 is blocked in with simple lit shapes. The look pass is step 2.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/plans/bar-v3.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | None |
| Actions | `Reset` (R): clean desk, fresh pencil |
| Slider | None |
| How to play | Drag in circles; slow and even; jerk or rush; R |
| Settings | Quality and Reset |
| Dev (`?dev`) | Curl: fastest, jerk limit, cm a turn, turns to a point. Picture: exposure. Camera: eight rows |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | None |
| Drag | A circle turns the pencil |
| Keys | R resets |
| Wheel, pinch, tilt | None |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Scene |
| Tier | three.js |
| Libraries | three, addons `RoundedBoxGeometry`, `RoomEnvironment` |
| Importmap | Word for word |
<!-- /gen:stack -->

Lit 3D objects with soft shadows need the Scene type.

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `stage`, `pageReady`, `whenVisible`, `onReducedChange`, `reduced`, `onQuality`, `pixelRatio` |
| `shared/intro.js` | `intro` |
<!-- /gen:shared -->

None.

## Files

<!-- gen:files -->
| File | Role |
|---|---|
| `index.html` | The page |
| `src/` | See `src/README.md` |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Shadow | Lamp shadow map | Depth | Soft shadows |
| Scene | Canvas | `MeshStandardMaterial` | Desk, sharpener, pencil, curl |

### Uniforms

None.

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `pixelRatio` |
| Slow-frame step | Own watch, as in Lathe |
| Idle | The loop stops when the hand, the pencil and the pieces rest |
| Reduced motion | The curl does not tremble near a break |
| Start-up | Shell default |
| Measured | Not measured |

## State and storage

| Key | Holds |
|---|---|
| `stimming.sharpener.*` | Dev rows only |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js 0.170.0 | Library | MIT | `CREDITS.md` |

## Tests and QA

`tests/sharpener-curl.test.mjs`: the grow and break rules, and the circle fit.

## Known issues

- No score, no colour choice yet: step 3. Bean `stimming-nbhr`.
- No favicon and no menu tile yet.

## Legacy build

None.

## History

| | |
|---|---|
| Epic | `stimming-p0bu` |
| Plans | `docs/plans/band8-interactive.md`, section 8 |
| Version | None |
