# Döner (`doner/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None |
| Motto | None |
| Shelf | Main, number 102, alpha, toy version 1.5 (Tom, 2026-12-07); on Slate |
| Stage | Alpha (Tom, 2026-12-07) |
| Series | Poke & pop (Tom, 2026-12-06) |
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
- The meat is stacked slices pressed on the spit, drawn in code. Outside: a lumpy crust, golden to roast, with small burnt bits and a dark rim beside a fresh cut. Inside: pale wavy layers with thin broken fat lines between them.
- The spit turns at real speed or slower: one turn in 20 s.
- A slice keeps the crust it had on the cone. On the knife it hangs from the blade and its top curls away from the meat. On release it falls, flops down and crumples into the tray; a long slice folds more. Most land crust up, some show the fresh cut. The slices pile up until Reset.
- Pack (P) makes a dürüm on the wooden board right of the tray, one step a tap: Bread drops a flatbread; Meat flies up to 8 slices from the tray onto it; Roll rolls it into a tube round the meat; Wrap slides a paper sleeve over half. The next Bread slides the dürüm off the board. With an empty tray, Meat waits.
- The camera eases to the board for each step and back to the spit 2.5 s after; a touch on the stage sends it back at once.
- The grill: brushed stainless steel drawn in code. A dark recess holds the burners in a steel frame; two side wings turn in round the meat and glow warm; a hood on top. The drip tray and the counter are steel, the counter darker; the board is worn wood with knife marks.
- The light is dim and warm: a low fill, a soft key, a warm rim, the burners, and one lamp over the counter on the tray and board.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/reference/bar.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | None |
| Actions | `Pack` (P): the label names the next step, Bread, Meat, Roll, Wrap. `Reset` (R): fresh meat on the spit; the tray and board clear |
| Slider | None |
| How to play | PRESS + DRAG DOWN to shave a slice; DRIFT IN to cut thicker; P to pack a dürüm, one step a tap; R for fresh meat |
| Settings | Quality and Reset |
| Dev (`?dev`) | Spit: seconds a turn, stop seconds. Heat: browning, heat width, burner glow, burner light. Meat: layers, fat, char, relief, shine. Knife: slice, drift to thick. Slices: curl. Light: fill, counter lamp. Picture: exposure. Camera: bearing, distance, height, look along, look-at height, lens, fit width; board bearing, distance, height, fit width |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Nothing on its own |
| Drag | Press on the meat and drag down: the knife cuts a flat sheet along the stroke. A drift toward the spit cuts thicker. The sheet hangs on the knife until release, then drops |
| Hover | The knife follows the pointer over the meat; the cursor is a white ring. Off the meat it waits to the right |
| Keys | P: next pack step. R: fresh meat |
| Wheel, pinch, tilt | None |

## Menu icon

The wrapped dürüm (Tom, 2026-12-06): `shared/menu/icons/doner.js`. Bread round the meat, a paper sleeve on the lower half, a warm halo. The roll leans toward the pointer; on hover the paper slips down and the meat lifts.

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
| `src/flesh.ts` | | The meat shader: crust, layers, fat and relief, drawn in code |
| `src/knife.ts` | | The pointer, the stroke and the long knife |
| `src/slices.ts` | | The sheet on the knife, curled; slices that fall, crumple and pile in the tray |
| `src/wrap.ts` | | The dürüm steps on the board, and the camera visit |
| `src/env.ts` | | A room for steel reflections, built at start |
| `src/view.ts`, `src/loop.ts` | | Camera and frame loop |
| `src/scene/world.ts` | | Scene, camera, lights, the turning group, sizes |
| `src/scene/grill.ts` | | Spit, plates, burner housing, wings, hood, tray, counter and board; brushed steel and wood drawn in code |
| `src/scene/heater.ts` | | The burner tiles, drawn in code, and their warm light |
| `src/ui/bar.ts` | | The bar spec |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Scene | Screen | `MeshStandardMaterial`; the meat patches it (`onBeforeCompile`) with noise in spit space and a per-vertex crust brown (`aBrown`); the burners use `MeshBasicMaterial` with a drawn map, not tone mapped | The grill, the meat, the knife and the slices, ACES tone map. Two warm point lights in front of the burners |

The meat shader draws colour, relief height and roughness from the spit-space position and the crust brown. Relief comes from screen derivatives of the height: no normal map. A steep change in brown marks a cut edge.

The slices use the same shader, two-sided. Each point reads its place on the cone from `aSpit`, so a slice shows the crust it was cut from. The front face is the crust; the back face is the fresh cut.

### Uniforms

| Uniform | Holds |
|---|---|
| `uSeed` | A random offset per cone |
| `uLayers` | Stacked slices per unit of height |
| `uFat`, `uChar` | How much fat and burnt bits show |
| `uBump` | Relief depth |
| `uPale`, `uGold`, `uRoast`, `uFatC`, `uCharC` | Fresh cut, first crust, roast crust, fat, char |

## Sound

None yet. Each layer waits for Tom.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `pixelRatio()` |
| Slow-frame step | None: one lit scene, no post passes |
| Idle | 60 s after the last input the spit runs down over 2 s, then the loop stops. A Pack step holds the loop until the camera is back |
| Reduced motion | The spit stops 3 s after the hand stops. The camera jumps to the board and back, with no ease |
| Start-up | Shell default |
| Measured | Bundle under 0.2 MB, no downloads. Idle stop checked with `?sleep=4000`, also after a Pack step. 1280 px, 375 x 812 and 812 x 375 frame the whole cone. Each slice is one draw call; 120 at most |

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

## Legacy build

None. Classic builds are gone (Tom, 2026-11-30).

## History

| | |
|---|---|
| Epic | `stimming-p0bu` |
| Plans | `docs/plans/doner.md` |
| Version | None |
