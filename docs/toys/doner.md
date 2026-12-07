# Döner (`doner/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None |
| Motto | None |
| Shelf | Lab, tag "Stimmings Lab" |
| Stage | None |
| Series | None |
| Accent | `oklch(0.72 0.13 50)` |
| Sound | No |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

A döner spit turns in front of the grill. Press on the meat and drag down: a long knife shaves one thin sheet, and the sheet drops into the tray.
The shaving carries the toy. Packing the meat into a dürüm is a short finish of a few taps (Tom, 2026-12-06).

## Rules

- One visual change per step. Tom judges each step live (`docs/plans/doner.md`).
- No sound until Tom names each layer.
- No salad, sauce, drips or smoke until Tom asks.
- No code shared with Lathe through `shared/`. Patterns are copied.

## Direction

- Close on the spit: a tight, dim view of the grill and the board. No shop around it (Tom, 2026-12-06).
- Long knife strokes: drag down the face of the cone; each stroke cuts one thin sheet that curls and drops (Tom, 2026-12-06).
- The heater browns the side that faces it. A fresh spot gives a brown crisp slice; a spot just cut gives a pale one until it comes round again (Tom, 2026-12-06).
- The heater: six glowing ceramic burner tiles on the back panel, and a warm light from them on the back of the meat. The heat faces the meat over 120 degrees, strongest in the middle.
- The crust goes from pale (a fresh cut) to golden to roast brown. One pass of the heater brings a cut back golden; more passes take it to roast brown.
- The spit turns at real speed or slower: one turn in 20 s.
- The grill is still grey blocks; the slices are plain strips in the colour of a fresh cut.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/plans/bar-v3.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | None |
| Actions | `Reset` (R): fresh meat on the spit; the tray clears |
| Slider | None |
| How to play | PRESS + DRAG DOWN to shave a slice; DRIFT IN to cut thicker; R for fresh meat |
| Settings | Quality and Reset |
| Dev (`?dev`) | Spit: seconds a turn, stop seconds. Heat: browning, heat width, burner glow, burner light. Knife: slice, drift to thick. Light: fill. Picture: exposure. Camera: bearing, distance, height, look along, look-at height, lens, fit width |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Nothing on its own |
| Drag | Press on the meat and drag down: the knife cuts a flat sheet along the stroke. A drift toward the spit cuts thicker. The sheet hangs on the knife until release, then drops |
| Hover | The knife follows the pointer over the meat; the cursor is a white ring. Off the meat it waits to the right |
| Keys | R: fresh meat |
| Wheel, pinch, tilt | None |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Scene |
| Tier | three.js |
| Libraries | three; addon `RoomEnvironment` |
| Importmap | Word for word |
<!-- /gen:stack -->

A lit solid that changes shape under the knife needs real 3D shading, so three.js 0.170 (`docs/stack.md`).

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `stage`, `pageReady`, `whenVisible`, `onReducedChange`, `reduced`, `pixelRatio`, `onQuality` |
| `shared/intro.js` | `intro` |
<!-- /gen:shared -->

None copied. The boot, loop, view and bar follow Lathe's files.

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | | The page |
| `src/main.ts` | | Boot |
| `src/setup.ts`, `src/state.ts` | | Renderer, intro, shared state |
| `src/cone.ts` | | The meat grid: radius and crust per cell round the spit, the flat cut and the heat; pure |
| `src/meat.ts` | | The meat mesh from the grid, rebuilt where a cut touched it |
| `src/knife.ts` | | The pointer, the stroke and the long knife |
| `src/slices.ts` | | The sheet on the knife; slices that fall and lie in the tray |
| `src/env.ts` | | A room for steel reflections, built at start |
| `src/view.ts`, `src/loop.ts` | | Camera and frame loop |
| `src/scene/world.ts` | | Scene, camera, lights, the turning group, sizes |
| `src/scene/grill.ts` | | Spit, plates, back panel, tray and counter in grey blocks |
| `src/scene/heater.ts` | | The burner tiles, drawn in code, and their warm light |
| `src/ui/bar.ts` | | The bar spec |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Scene | Screen | `MeshStandardMaterial`; the meat uses vertex colours from its crust; the burners use `MeshBasicMaterial` with a drawn map, not tone mapped | The grill, the meat, the knife and the slices, ACES tone map. Two warm point lights in front of the burners |

### Uniforms

None.

## Sound

None yet. Each layer waits for Tom.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `pixelRatio()` |
| Slow-frame step | None yet (step 7) |
| Idle | 60 s after the last input the spit runs down over 2 s, then the loop stops |
| Reduced motion | The spit stops 3 s after the hand stops |
| Start-up | Shell default |
| Measured | Not yet |

## State and storage

| Key | Holds |
|---|---|
| `stimming.doner.*` | Dev rows that persist |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js 0.170 | Library | MIT | `CREDITS.md` |

## Tests and QA

`tests/doner-cone.test.mjs`: the fresh cone, the flat cut, a repeat cut, the core, the heat by side and by turn, a done crust.

## Known issues

- No favicon yet: `shared/favicons/doner.png` gives a 404 until Tom runs `tools/favicons.mjs`.
- A short landscape stage cuts the top of the cone a little (step 7).

## Legacy build

None. Classic builds are gone (Tom, 2026-11-30).

## History

| | |
|---|---|
| Epic | `stimming-p0bu` |
| Plans | `docs/plans/doner.md` |
| Version | None |
