# Lathe (`lathe/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None |
| Motto | None |
| Shelf | Main, number 101, alpha, toy version 1.5 (Tom, 2026-12-07); on Slate |
| Stage | Alpha (Tom, 2026-12-07) |
| Series | None |
| Accent | `oklch(0.74 0.11 70)` |
| Sound | No |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

Free turning at a wood lathe. The pointer is the chisel: hold it to the spinning wood and the shape comes out.
The shape, the shavings and the bite of the chisel carry the toy (Tom, 2026-12-06). There is no target and no score.

## Rules

- Lathe shares no code with Pottery wheel. Keep it hard, cutting and mechanical.
- It must not read as Spark wheel with wood.
- One visual change per step. Tom judges each step live (`docs/plans/lathe.md`).
- No sound until Tom names each layer.

## Menu icon

- On the Slate (Tom, 2026-12-06: "put on slate -- come up with some interactive icon designs").
- Round 1: `icons/spike-lathe-1.html`. A, shaded object: a beech spindle between the centres, half raw blank in dark old skin, half turned pale (a bead, a cove, a bead), a gouge from below. D, isometric block: square stock on the iso axis, turned round in the middle.
- Tom picked A (2026-12-06: "A is good"); it is the menu icon (`shared/menu/icons/lathe.js`). Hover runs the lathe up: the grain slides round, then smears into rings. The gouge follows the pointer along the work; up cuts deeper; curls fly. Leave, and it runs down to a fresh blank.

## Direction

- A close 3D view of a real lathe, seen a little from above and in front (Tom, 2026-12-06).
- Free turning; Reset gives a fresh blank (Tom, 2026-12-06).
- Woods (Tom, 2026-12-06): fifteen planned, real to forbidden; `docs/plans/lathe.md` step 5 holds the list. Built: beech; walnut (cool dark chocolate, long dark streaks, open pores, no flecks); burl (red brown, the rings swirl every way, dark clouds, eyes: dark knots in pale rings, pin knots in clusters); spalted maple (pale maple, grey stain in patches, black zone lines at three scales, the finest where the stain is); olive (honey yellow, thin dark wavy lines along the grain in bunches, over soft streaks); ebony (near black, faint brown streaks, a fresh cut takes a shine: `gloss` lowers the cut's roughness and the fibre sheen); bog oak, the first Strange wood (grey black, open pores, pale silver rays, larger and longer by `fleckSize`); petrified wood (`stone`: the rings become bands of cream, rust, grey and black from early, late, streak and fleck, mottled, with quartz glints; gloss 0.85); ember wood (`glow`: near black char checked into uneven blocks around the spindle; some cracks glow orange, the rest are cold; the cracks run in, so a cut groove shows them hotter); amber heart (plain pine outside; a core of amber round the spindle, `heart` 0.27 of the 0.42 radius, found by cutting down: dark resin clouds, pale flow lines, a few trapped specks and bubbles, a dark resin-soaked band at its rim, glossy, a faint inner light); weeping heartwood, the first Forbidden wood (`sap`: pale sapwood outside; a dark wine red heart round the spindle, `heart` 0.33, found by cutting; the heart is damp, sap stands on it in round glossy drops and runs in thin tears along the grain); watching burl (`iris`, with `burl`: dark burl full of eyes, set in ten rows round the spindle at any depth; each eye has a shaded white, a dark lid rim, a yellow iris with a dark ring, and a pupil that turns to the camera, from the camera position in piece space; the eyes are wet on a cut); star wood (`stars`: night blue black, stars at every depth from points in 3D cells, a few bright ones with halos, all by `uGlow` emission; a wispy nebula of streak violet and fleck teal gives its own coloured light; gloss 0.5); ringless wood (`ringless`: one even bone tone with a slow drift, no rings, fibres, pores or relief; gloss 0.35); elder heartwood (`elder`: grey brown, 180 rings a unit that blend to their mean below a pixel, darker toward the spindle with age; wavy gold silk from fleck that shifts as the camera moves; gloss 0.3). Shavings and dust take the wood's colour.
- A Motor switch starts and stops the lathe. It runs up over 3.5 s and down over 5 s. Wood that does not turn does not cut. The cut loads the motor: wood removed a second, eased, takes up to 70% of the speed (`LOAD.sag`; a moderate cut drops 3 turns a second to about 2.2); the spin falls in 0.5 s under load and recovers on the run-up rate. A slower spin also feeds slower. A heavy cut chatters: from a load of 0.02 a second, full at 0.08, the chisel shakes up to 0.006 and the view up to 0.004 scene units, a new random offset each frame, scaled by the spin; reduced motion keeps both still. A very heavy cut can catch: from a load of 0.06 a second, up to 1.5 catches a second at 0.15, at most one in 1.5 s (`CATCH`). A catch digs the edge in up to 0.025 over the nose width plus a little, ragged station to station, and marks the stations torn; throws the tool back off the wood for 0.35 s; drops the spin to 55%; jolts the handle up and the view (not under reduced motion); and throws a burst of chips. Torn stations show torn fibres in patches: pale tufts, dark pits, deep relief, fully rough. A clean cut 4 mm below takes the tear off; a fresh blank has none. Spin blur follows the speed: short streaks in the run-up, a soft smear at full speed. The front of the work runs down past the edge.
- The cut throws shavings by the wood it removes: curls lift up off the flute, chips spray down. They tumble, land on the banjo, the bed or the bench, and pile up until Reset. Instanced meshes, 400 curls and 900 chips; the oldest go first (Tom, 2026-12-06).
- The cut also throws fine dust: grains and soft haze. The air carries it: the spinning work drags it round, slow eddies stir it, the warm shade lifts it into the beam and holds it there. It floats: grains answer the air slowly, each wanders on its own, and the eddies are broad and slow. It glows in the lamp beam, dims in the blank's shadow, and fades out over 18 to 32 s. When the air is full, the cut makes no new dust; no grain is cut short (Tom, 2026-12-06: "float a lil more"). While dust is in the air the loop runs at 30 fps (Tom, 2026-12-06). The feed is slow, and a deep cut drags the gouge along the rest (Tom, 2026-12-06).
- A small dim workshop with one warm practical lamp. No neon.
- Three views: an angled close view on the wood, an iso view and a wide view (Tom, 2026-12-06).
- PBR and fidelity on the wood, the chisel and the lathe, one pass each (Tom, 2026-12-06).
- The lathe is a green-grey cast iron machine: two ground ways, a headstock with a dial and start and stop buttons, an outboard handwheel, a tailstock with a quill, a handwheel and a lock lever, a banjo and a round T rest. The spur, the live centre cone and the handwheel turn with the work.
- One machine lamp, clamped to the headstock, lights the work warm, about 2700 K, with soft shadows (Tom, 2026-12-06). A cool sky fill over warm wood, a cool window light, a faint rim and a soft warm ceiling wash on the wall and bench keep the shop dim but readable. Fog fades the far shop into warm dark (Tom, 2026-12-06: "a more gentle fill and mood scene light").
- The machine paint is satin green grey on cast iron, chipped to bare iron along the edges, with orange peel and a little grime. The ground steel shows fine grinding streaks. Colour, roughness, metal and bump maps are drawn in code at start, as on the bread machine's board (Tom, 2026-12-06: "pbr the machine").
- The bench top is seven old oak planks along x, dark with oil, paler and drier in the middle, with oak rays, dusty seams, oil stains, mug rings, dents and chisel nicks. Colour, roughness and a normal map from a drawn height, on a rounded slab (Tom, 2026-12-06: "pbr the table").
- The tools: satin steel with fine polish lines along the bar, so the room blurs in it; dull old brass; oiled ash with raised grain lines. On the wall the handles take less of the room (Tom, 2026-12-06: "shade the tools a bit better").
- The lathe stands on an oiled oak bench in front of a brown pegboard wall. Four spare gouges lie on pegs above the tailstock end; their steel mirrors the room at a third of the strength of the tool in hand (2026-12-06).
- The gouge lies on the tool rest and never passes through it. The handle tips down to put the edge at centre height; it swings and rolls a little with the cut.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/reference/bar.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | View (segments, keys 1 2 3): Close, Iso, Wide; remembered in `stimming.lathe.view` |
| Actions | `Wood` (W): opens the shared ribbon tray of woods, grouped Real, Strange, Forbidden, each tile a drawn swatch; a pick puts a fresh blank of that wood on the lathe and is remembered in `stimming.lathe.wood`. The button shows the wood's name. `Tool` (T): the same tray for tools, each tile the groove its nose cuts and its bar end on; a pick puts that tool in hand, sets its nose, feed and share of curls, chips and dust, and is remembered in `stimming.lathe.tool`. Gouges and Chisels are the tray's groups. Built: spindle gouge, roughing gouge, skew chisel, parting tool, scraper. `Motor` (Space): switches the motor on or off; the button shows it pressed while on. The lathe starts off. `Reset` (R): a fresh blank; the shavings and the dust go |
| Slider | None |
| How to play | W for a wood; T for a tool; Space for the motor; hold and move to cut; higher cuts deeper; 1 2 3 for the view; R for a fresh blank |
| Settings | Quality and Reset |
| Dev (`?dev`) | Lathe: spin, run-up seconds, run-down seconds, load (most speed lost), chatter (the view takes two thirds of the tool's). Chisel: feed and nose half width (the tool sets them), reach, shavings, dust. Wood: spin blur, old skin, relief, rings. Light: lamp power, lamp cone, lamp edge, room fill. Picture: exposure. Camera: bearing, distance, height, look along, look-at height, lens, fit width; a View pick loads them. |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Hold the chisel to the wood: it cuts while held; the cursor is an amber dot |
| Drag | Left and right move along the piece; up cuts deeper, down eases off |
| Hover | The chisel follows the pointer over the wood; the cursor is a white ring. Over the bar it is the usual arrow, and the chisel pulls back |
| Keys | 1, 2, 3: Close, Iso, Wide view. R: a fresh blank |
| Wheel, pinch, tilt | None |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Scene |
| Tier | three.js |
| Libraries | three; addons `RoomEnvironment`, `RoundedBoxGeometry` |
| Importmap | Word for word |
<!-- /gen:stack -->

A lit turned solid with a changing profile needs real 3D shading, so three.js 0.170 (`docs/stack.md`).
The grain is procedural: no texture files. The gouge handle draws its ash streaks into a small canvas at start.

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
| `src/setup.ts`, `src/state.ts` | | Renderer, intro, shared state |
| `src/profile.ts` | | The radius profile, the cut and the catch tear; pure |
| `src/piece.ts` | | The turned mesh from the profile, and the cut flag per ring |
| `src/wood.ts` | | The grain shader, drawn in code |
| `src/env.ts` | | A room environment for reflections, built at start |
| `src/tool.ts` | | The pointer, the cut, and the gouge seated on the rest |
| `src/chisel.ts` | | A tool from its kind: a fluted round bar, or a flat bar with a skewed double bevel or ground from below, square or round-nosed, brass ferrule, ash handle |
| `src/tools.ts` | | The tools: steel shape, nose width and cup, feed, curls, chips and dust; the tray tile |
| `src/scene/world.ts` | | Scene, camera, lights, the turning group |
| `src/scene/rig.ts` | | The lathe: bed, headstock, tailstock, banjo, tool rest |
| `src/woods.ts` | | The woods: name, group, colours, flecks, streaks, pores, rings, burl and eyes, spalting; the tray swatch |
| `src/scene/finish.ts` | | Drawn maps: chipped paint on cast iron, ground steel streaks, tool steel polish lines, the oak bench top |
| `src/scene/lamp.ts` | | The machine lamp on its arm, and its warm spot light with shadows |
| `src/scene/room.ts` | | The shop: oak bench, pegboard wall, spare gouges on pegs |
| `src/scene/shavings.ts` | | Curls and chips from the cut: they fly, tumble, land and stay until Reset |
| `src/scene/dust.ts` | | Fine dust from the cut, carried by the air, lit by the lamp |
| `src/view.ts`, `src/loop.ts` | | Camera and frame loop |
| `src/ui/bar.ts` | | The bar spec |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Shadow | 2048 px depth map | `MeshDepthMaterial` | The lamp's spot light; every solid part casts and takes shadow; the lamp does not |
| Scene | Screen | `MeshStandardMaterial`; the piece uses `MeshPhysicalMaterial` with sheen, patched with `onBeforeCompile`, and reflects a `RoomEnvironment` | The lathe, the piece and the chisel, ACES tone map |

### Uniforms

The wood (`src/wood.ts`). Grain lives in piece space: x runs along the grain.

| Uniform | Type | Meaning | Range or default |
|---|---|---|---|
| `uPith` | vec2 | The pith, off the spin axis; each blank picks a new one | 0.7 to 1.9 from the axis |
| `uRings` | float | Growth rings per scene unit | 22, 0.8 to 1.2 times per blank |
| `uWobble` | float | How far the rings wander | 0.035 |
| `uEarly`, `uLate`, `uFleck` | vec3 | The wood's colours: early wood, late wood, ray flecks (beech shown) | `#d6a77a`, `#a8724a`, `#8a5a38` |
| `uStreak`, `uEye` | vec3 | Mineral streaks; burl eyes | per wood |
| `uFleckAmt`, `uStreakAmt`, `uPoreAmt` | float | How much flecks, streaks and pores show | per wood |
| `uBurl` | float | Burl: the rings swirl, dark clouds, eyes and pin knots | 0, burl 1 |
| `uStreakFreq` | float | How close streaks lie; over 1 adds olive's wavy lines | 1, olive 2.6 |
| `uGloss` | float | How much smoother a fresh cut is: roughness times 1 minus gloss; the side sheen drops by the same share | 0, ebony 0.6 |
| `uFleckSize` | float | Ray size against beech's; the ray grows across by it and along by its square | 1, bog oak 2.4 |
| `uGlow` | vec3 | Glow colour times `glowAmt`, added as emission; a fresh cut glows hotter | black, ember #ff5a14 × 3, amber #ff8a14 × 0.15 |
| `uAmber`, `uHeart` | vec3, float | Amber heart: the resin colour, and the heart's radius from the spindle | black and 0, amber #c27408 and 0.27 |
| `uSap` | vec3 | Weeping heartwood: the sap colour; the heart radius is `uHeart` | black, weeping #8a0e12 (heart 0.33) |
| `uIris` | vec3 | Watching burl: the iris colour; the fragment shader also reads `uPieceInv` to find the camera in piece space | black, watching #b39a3a |
| `uSpalt`, `uLine`, `uStain` | float, vec3 | Spalting: strength, zone line colour, stain colour. Lines are noise contours, kept a pixel wide or more by `fwidth` | 0, spalted maple 1 |
| `uBump` | float | Relief depth of fibres, pores and the sawn skin, by screen derivatives | 0.0025 |
| `uSkin` | float | Brightness of the uncut surface against fresh wood | 0.72 |
| `uBlur` | float | The smear angle: 0.4 rad per turn a second, times Spin blur. The grain smears over it in 3 to 12 taps, each pixel shifted by a random step; relief fades with it | 0 at rest |
| `uPieceInv` | mat4 | World to piece space, each frame | |

Per-ring attributes: `aCut` (1 where a cut took the skin off) and `aAO` (light a groove still gets, from the walls within 12 stations).

## Sound

None yet. Each layer waits for Tom.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `pixelRatio()` |
| Shadows | One 2048 px PCF map from the lamp, radius 4 |
| Slow-frame step | After 4 s, lively frames slower than 1/38 s for 2 s drop the pixel ratio one rung (High to Standard, Standard to 1); real frame time, capped at 0.25 s a frame; never back up |
| Idle | The motor switches off 60 s after the last input; the spin runs down over 5 s, not the standard's 2 s (Tom, 2026-12-06: "Keep 5 s"), and the dust settles, then the loop stops |
| Shader size | Each wood compiles only its features (`W_FLECK`, `W_STREAK`, `W_WAVY`, `W_BURL`, `W_SPALT`, `W_STONE`, `W_EMBER`, `W_AMBER`, `W_WEEP`, `W_WATCH`, `W_STAR`, `W_RINGLESS`, `W_ELDER` defines), since the 12 blur taps repeat the grain. A wood's first pick compiles in about 1 s; the union of all features took over 20 s on first load (2026-12-06) |
| Reduced motion | The motor switches off 3 s after the hand stops |
| Start-up | Shell default |
| Hidden tab | The loop stops at once (`whenVisible`) |
| Context loss | The loop stops; on restore the reflection room is baked again (`rebake`) and every material takes it |
| Measured | 2026-12-06, in-app pane: first frame about 1.1 s warm; toy files about 100 kB; idle draws no frames; context loss restores the full picture. Cold load and live frame rate wait for Tom |

## State and storage

| Key | Holds |
|---|---|
| `stimming.lathe.view` | The view: close, iso or wide |
| `stimming.lathe.tool` | The tool in hand |
| `stimming.lathe.*` | Dev rows that persist |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js 0.170 | Library | MIT | `CREDITS.md` |

## Tests and QA

`tests/lathe-profile.test.mjs`: the cut and the removed volume.

## Known issues

None.

## Legacy build

None. Classic builds are gone (Tom, 2026-11-30).

## History

| | |
|---|---|
| Epic | `stimming-p0bu` |
| Plans | `docs/plans/lathe.md` |
| Version | None |
