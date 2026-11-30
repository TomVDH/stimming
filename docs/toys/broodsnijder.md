# Broodsnijmachine (`broodsnijder/`)

| | |
|---|---|
| Dutch | Broodsnijmachine /ˈbroːt.snɛi̯.maːˌʃi.nə/ |
| Motto | None |
| Shelf | Lab, tag "Stimming Lab" |
| Stage | None |
| Series | Belgium |
| Accent | `oklch(0.84 0.1 80)` |
| Sound | No |
| Legacy build | No |
| Signed off | No |

Bean: `stimming-fs0e` (the MVP).

## Idea

The bread slicer on a Belgian bakery counter.
A hand lays a loaf in the cradle and pulls the lever; the blade bank shakes through the loaf.
The slices slide out and fan apart; a tap pushes them into the paper bag, and a clip closes it.
The pleasure is the lever, the shake of the blades and the fan of slices.

## Rules

- MVP: one loaf type, one loop. Tom judges it before more is built.
- No words on the stage.
- No sound layer until Tom names one.
- Broodautomaat (`bread/`) is a different toy. Do not change it from here.
- One visual change at a time. Tom judges each one live.

## Direction

None yet. Tom picked the idea on 2026-11-29: "Lay a loaf in the cradle, pull the lever, and the bank of blades shakes through the loaf. The slices slide out onto the chute; push them into the paper bag and close it with the clip. Then the next loaf."
The brief asks for real materials: enamel, steel blades, crust and crumb, crumbs that fall.

## Controls

Bar: v3 over v2, from one `bar` spec.

| Slot | Holds |
|---|---|
| Top left (choice) | None |
| Bottom left (actions) | Next (Space): does the next step of the loop |
| Bottom right (slider) | None |
| Key strip | drag: loaf in. pull: slice. tap: bag. space: next. |
| Settings | Quality, Reset |
| Dev (`?dev`) | Camera: turn, height, distance, lens |

| Gesture | Does |
|---|---|
| Drag the loaf | Moves it. A release near the cradle lays it in; elsewhere it goes back. |
| Drag the lever | The lever follows the pointer along its arc. The cut is the lowest point the lever reached. A free lever springs back. |
| Tap the slices | Bags them: the fan closes, the loaf slides into the bag, the clip snaps on, the bag leaves. A new bag and a fresh loaf arrive. |
| Keys | Space: the next step. |
| Wheel, pinch, tilt | None |

The lever works with no loaf in the cradle; the blades shake less.
The cut finishes alone once the loaf is clear of the blades (`p >= 0.9`).

## Renderer and libraries

| | |
|---|---|
| Stack type | Scene |
| Tier | three.js |
| Libraries | three 0.170.0; addons `RoundedBoxGeometry`, `RoomEnvironment` |
| Importmap | Word for word |

The enamel, the steel and the crust need lights and shadows, so the tier is three.js (`docs/stack.md`).

## Shared modules

| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `whenVisible`, `pageReady`, `stage`, `pixelRatio`, `onQuality`, `linFit`, `css`, `reduced`, `onReducedChange` |
| `shared/intro.js` | `intro` |

Local copies of shared code: none.

## Files

| File | Lines | Role |
|---|---|---|
| `index.html` | 63 | The page |
| `main.js` | 617 | Scene, machine, state, tweens, crumbs, pointer, frame loop |
| `loaf.js` | 173 | The loaf as 15 slices; crust and crumb textures made on a canvas |

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Shadow | 2048 px map | Depth | One warm directional lamp, PCF soft |
| Scene | Canvas | `MeshStandardMaterial`, ACES tone map | Draws all; a `RoomEnvironment` map lights the steel |

No post chain.

### Uniforms

None.

## Sound

None. The page passes `silent: true`.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `pixelRatio(w, h)` with the shell defaults |
| Slow-frame step | None |
| Idle | The loop stops when no tween, drag, lever spring, blade shake or crumb moves. The page has no ambient motion. |
| Reduced motion | Small, slow blade shake; a third of the crumbs; no clip overshoot |
| Start-up | Shell default; all geometry and textures build before the first frame |
| Measured | Not measured |

## State and storage

None of its own. The shell stores Quality.

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js 0.170.0 | Library | MIT | `CREDITS.md` |

## Tests and QA

No test file. `?qa` sets `globalThis.__slicer` (`S`, `next`, `reset`, `run(sec)`, `raf`, `tweens`); `run` steps the toy by hand when the pane throttles frames.
Checked on 2026-11-29 in the in-app pane at 1008 x 752: the loop by pointer and by Space, Reset, a clean console but for the favicon, zero frame requests at rest.
Not checked: reduced motion live (the pane cannot emulate it; the code paths are read only), a real device, a visible-pane frame rate.

## Known issues

- `shared/favicons/broodsnijder.png` is missing, so each load logs one 404. The favicon tool needs Playwright; it waits for Tom.
- The Lab view lists a toy only from a tile in the menu `index.html`. This toy has none yet; a menu change needs Tom's yes.
- The shell blocks phones for every toy (`stimming-k6aj`), so no phone layout is checked.
- The loaf hop into the cradle can pass through the blade frame.
- A dragged loaf can pass through the machine.

## Legacy build

None.

## History

| | |
|---|---|
| Epic | None |
| Plans | None |
| Version | None |
