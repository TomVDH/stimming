# Pencil sharpener (`sharpener/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None |
| Motto | None |
| Shelf | Main, number 114 |
| Stage | Beta |
| Series | Odd one out |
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
- A held left or right arrow key turns it at one turn a second, eased in and out. It never breaks the curl.
- Either way round cuts. The other way, mid curl, cuts nothing.
- The curl breaks on speed only: over 2.6 turns a second, or a sudden leap.
- A curl under 2 cm cannot snap, so every hand sees wood.
- A sharp point drops the whole curl and a fresh pencil comes in.
- The best is the longest curl of one pencil. It stays through Reset.
- A new colour is a new pencil: the curl in hand comes off.

## Direction

- A desk close up, one warm lamp, no neon.
- A walnut desk, a cloth book, a squared page, a mug and a brass lamp with a green shade.
- A waisted metal sharpener and a lacquered pencil with a scalloped point.
- Every texture is drawn in code.
- The length stands above the curl: Iosevka Term Slab 800, the best in 500.
- Near a break the length turns orange and shakes. A break sprays crumbs and knocks the pencil.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/reference/bar.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | Pencil (segments): Yellow, Red, Green |
| Actions | `Reset` (R): clean desk, fresh pencil |
| Slider | None |
| How to play | Drag in circles; left and right arrows; slow and even; jerk or rush; 1 2 3; R |
| Settings | Quality and Reset |
| Dev (`?dev`) | Curl: fastest, jerk limit, cm a turn, turns to a point. Picture: exposure. Light: lamp power, room fill. Camera: twelve rows |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | None |
| Drag | A circle turns the pencil |
| Keys | Left and right arrows turn the pencil while held; 1 2 3 pick the pencil, R resets |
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
| `shared/stim.js` | `initPage`, `stage`, `pageReady`, `whenVisible`, `onReducedChange`, `reduced` |
| `shared/intro.js` | `intro` |
| `shared/detail.js` | `detail` |
<!-- /gen:shared -->

None.

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | 92 | The page and the length text styles |
| `src/main.ts` | 37 | Boot |
| `src/setup.ts` | 36 | Stage, canvas, renderer, intro |
| `src/state.ts` | 17 | Shared values |
| `src/curl.ts` | 87 | Grow and break rules, circle fit |
| `src/turn.ts` | 94 | The circle drag and the arrow keys |
| `src/loop.ts` | 101 | Frame loop, Reset, pencil pick |
| `src/view.ts` | 55 | Camera, size, slow-frame step |
| `src/env.ts` | 14 | Reflection room |
| `src/textures.ts` | 98 | Textures drawn in code |
| `src/ui/bar.ts` | 70 | Bar, help and Dev rows |
| `src/ui/tally.ts` | 59 | Length and best |
| `src/scene/world.ts` | 42 | Scene, camera, lights |
| `src/scene/desk.ts` | 62 | Desk, book, page, mug |
| `src/scene/sharpener.ts` | 63 | Metal sharpener |
| `src/scene/lamp.ts` | 43 | Desk lamp |
| `src/scene/pencil.ts` | 151 | Pencil and its swap |
| `src/scene/ribbon.ts` | 193 | Curl and fallen pieces |
| `src/scene/crumbs.ts` | 78 | Crumbs |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Shadow | Lamp shadow map | Depth | Soft shadows |
| Scene | Canvas | `MeshStandardMaterial`, `MeshPhysicalMaterial` | The desk and all on it |

### Uniforms

None.

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `detail().dpr` |
| Framing | Under 0.9 aspect: a higher, nearer eye and a 6.5 cm half width, so the desk fills the stage and fallen curls stay in view. Under 500 px high: the scene sits lower |
| Slow-frame step | `shared/detail.js`, one rung: lower pixel ratio and a 1024 shadow map. A new quality choice clears it |
| Idle | The loop stops when the hand, the pencil and the pieces rest |
| Reduced motion | No tremble, shake or knock; fewer crumbs |
| Start-up | Shell default |
| Measured | 2026-12-06: 2.8 ms a frame at 1280 x 800, scripted frames in the in-app pane. First frame and phone: not measured |

## State and storage

| Key | Holds |
|---|---|
| `stimming.sharpener.best` | Longest curl in cm |
| `stimming.sharpener.pencil` | Pencil colour |
| `stimming.sharpener.*` | Dev rows |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js 0.187.0 | Library | MIT | `CREDITS.md` |

## Tests and QA

`tests/sharpener-curl.test.mjs`: the grow and break rules, the circle fit, and the held key.
A change here checks: 1280 x 800, 375 x 812, 812 x 375, rest with no frames, context loss.

## Known issues

- How to play draws the two tips (slow and even, jerk or rush) as keycaps under Keyboard.
- In a wide or low window a curl that falls near the front can pass the bottom edge.
- Not tried on a real phone.
- The menu tile is in Slate (`shared/menu/icons/sharpener.js`); Tom keeps the icon (2026-12-06).

## Legacy build

None.

## History

| | |
|---|---|
| Epic | `stimming-p0bu` |
| Plans | `docs/plans/band8-interactive.md`, section 8 |
| Version | 1.5 |
