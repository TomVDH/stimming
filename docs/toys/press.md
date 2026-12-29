# Hydraulic press (`press/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None yet |
| Motto | None yet |
| Shelf | Main, number 104, beta, toy version 1.5 (Tom, 2026-12-07); on Slate |
| Stage | Beta (Tom, 2026-12-07) |
| Series | None |
| Accent | `oklch(0.70 0.02 250)` |
| Sound | No |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

A slow, heavy hydraulic press crushes one thing at a time. Hold to drive the ram down; let go and it rises.
Each thing fails its own way. A drink can folds ring by ring from the top. A wood block on end splits along the grain four times; each piece kinks outward and splinters fly.
A rubber ball squashes flat and springs back. Near half its height it bursts: the ram drops, the skin lies flat, and scraps fly.
A glass tumbler holds still near the press limit, then shatters. Shards and dust fall on the bed, and the ram grinds them.
A brick on edge takes a big load and cracks. Then it crumbles: the ends fall away, and the ram breaks the rest to rubble and red dust.
A copper slug never breaks. It yields, barrels out and flattens to a disc, harder and harder to press.
A clay block is soft most of the way. It flows out into a round cake; its side swells into a lip, and the lip splits at the edge.
A sponge cake with cream and jam squashes a long way at a soft load, the cream oozing out. It packs hard at the end, and when the ram lifts only half of the crush slowly comes back.
A CRT television (the TV tree classic set) flexes, then its case cracks and caves. The tube holds near the press limit, then implodes with a flash and a puff of phosphor: the ram falls, and glass, case chips and board bits fly. The ram crushes the wreck flat.
A transistor radio flexes, then its two shells split apart: the dial glass pops off and the chrome grille buckles out. The shells fold at a low load until the ram meets the 9 V battery. The battery holds, then shoots out of the side, with capacitors and board bits; the wreck crunches flat.
A smartphone stands on end in a steel jig. It bows; the glass cracks in a spreading web, and the display glitches and dies. Then the frame kinks and folds in half backward, the battery swells at the crease, and smoke squeezes out from under the ram.
A twin-bell alarm clock: the chrome bells crumple flat first. The enamel drum then squashes into an oval at full length; the face glass pops off. When the ram meets the works, brass gears, pins and the mainspring burst out, and the drum crunches flat.

A chrome toaster: the shell folds in big sharp creases and the lever knob snaps off. When the frame inside gives, the crumb tray shoots out with crumbs and mica flakes, and the shell crunches flat.

A beige keyboard on its tilt feet: the feet snap and the board drops flat. The keys bottom out, then the caps pop off one by one and skid out over the bed and onto the floor. The ram crushes the switches, the case cracks in two, and the halves bend into a shallow V with the green circuit board in the crack.

## Rules

- The ram is slow and heavy. It slows under load, lurches when a thing gives, and stalls when the thing is solid.
- A crushed thing stays crushed. Only Reset puts a fresh one on the bed.
- New things come one per step, each with its own failure. Tom names any thing beyond the plan.

## Direction

- Front on, a little from above. The bed, the thing and the ram face fill the frame.
- The gauge reads 0 to 400 bar; the press limit is 350 bar, in the red. The needle kicks back when a thing gives.
- PBR like Bread Machine and Lathe (Tom, 2026-12-06): maps drawn per pixel, physical materials, clear coat on the paint.
- Paint: a deep worn blue, chipped to bare steel on the edges. Columns and rod: hard chrome. Bed: ground steel, an oil ring in the middle, rust at the rim.
- The shop: dim, one warm enamel pendant over the bed, a faint cool window rim from behind. Concrete floor, painted block wall in the fog, a worn yellow safety line round the press.
- Plan: `docs/plans/press.md`.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/reference/bar.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | None |
| Actions | `Thing` (T): a ribbon tray of things, with canvas swatches. `Reset` (R): the ram goes home and a fresh one stands on the bed |
| Slider | None |
| How to play | Hold, let go, Space, T, R |
| Settings | Quality and Reset |
| Dev (`?dev`) | Ram: approach, speed under load, return, frame give. Can: fold size, fold reach, lobes. Wood: wood bow. Gauge: needle spring, needle damping. Light: lamp power, cone, edge, window rim, room fill. Picture. Camera. |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Hold: the ram comes down. Let go: it rises. Any held pointer or the key keeps it down |
| Drag | None |
| Keys | Space or Down: hold to press. T: things. R: a fresh one |
| Wheel, pinch, tilt | None |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Scene |
| Tier | three.js |
| Libraries | three (0.170.0), `RoomEnvironment` addon |
| Importmap | Word for word |
<!-- /gen:stack -->

A lit 3D machine and a deforming metal mesh need three.js; WebGL is enough.

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `stage`, `pageReady`, `whenVisible`, `onReducedChange`, `onQuality`, `pixelRatio` |
| `shared/intro.js` | `intro` |
<!-- /gen:shared -->

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | 60 | The page: importmap, stage, about |
| `src/main.ts` | 43 | Boot: shadows, visibility, resize, context loss, first frame |
| `src/setup.ts` | 36 | Renderer, intro, stage and the `.fail` line |
| `src/env.ts` | 8 | The room environment map |
| `src/state.ts` | 11 | Loop state shared by modules |
| `src/loop.ts` | 32 | The frame loop: runs while anything moves |
| `src/input.ts` | 31 | The hold: pointers, Space and Down |
| `src/view.ts` | 34 | The camera and the canvas size |
| `src/ram.ts` | 65 | Ram travel against a load; frame stretch and the give |
| `src/thing.ts` | 146 | The things (`Kind`), the one on the bed, and the press state |
| `src/can.ts` | 86 | Can load curve and fold layout |
| `src/wood.ts` | 75 | Wood load curve, cracks, pieces and the kink |
| `src/ball.ts` | 52 | Ball load curve, the burst, the squash and the burst skin shapes |
| `src/brick.ts` | 29 | Brick load curve: the crack, the crumble, the rubble crunch |
| `src/copper.ts` | 37 | Copper slug load: yield, hardening, plate grip; the barrel shape at one volume |
| `src/clay.ts` | 54 | Clay load and the cake shape: plan superellipse, lip, one volume |
| `src/cake.ts` | 32 | Cake load as foam: stiff, a soft plateau, packing; the layers; half spring-back |
| `src/glass.ts` | 28 | Glass load curve: the hold, the shatter, the shard crunch |
| `src/radio.ts` | 35 | Radio load: case flex, the split, creasing shells, the battery hold and pop, the wreck crunch |
| `src/phone.ts` | 33 | Phone load: the buckle, the bow, the glass crack, the kink, the fold, the stack crunch |
| `src/alarm.ts` | 37 | Alarm clock load: soft bells, the drum ring to the glass pop, the oval squash, the works, the spill |
| `src/toaster.ts` | 35 | Toaster load: the shell folds, the frame peak, the tray shot, the flat crunch |
| `src/keyboard.ts` | 36 | Keyboard load: the feet snap, key travel, the cap pops, the switches, the case crack |
| `src/crt.ts` | 35 | CRT load: case flex, crack, cave, the tube hold and implosion, the wreck crunch |
| `src/scene/world.ts` | 16 | Scene, camera, fog, fill and rim light |
| `src/scene/frame.ts` | 79 | The press: base, bed, columns, crown, cylinder, ram, gauge hose |
| `src/scene/finish.ts` | 378 | PBR maps per face: paint, ground and chrome steel, the bed top, concrete, the block wall, sawn and split wood, red rubber, fired and broken clay, turned copper, wet clay, sponge, cream and jam |
| `src/scene/gauge.ts` | 107 | The pressure gauge: dial face drawn in a canvas, needle on a damped spring |
| `src/scene/lamp.ts` | 63 | The pendant lamp and its warm spot light, with shadows |
| `src/scene/room.ts` | 36 | Floor, wall and the safety line |
| `src/scene/canmesh.ts` | 78 | The can mesh |
| `src/scene/woodmesh.ts` | 126 | The wood staves, their kinks, and the splinters |
| `src/scene/ballmesh.ts` | 104 | The ball mesh, its burst, and the rubber scraps |
| `src/scene/glassmesh.ts` | 92 | The tumbler, its shards and its dust |
| `src/scene/brickmesh.ts` | 216 | The brick as Voronoi chunks; the crack, the falling chunks, rubble and dust |
| `src/scene/coppermesh.ts` | 60 | The slug: a turned profile that barrels and flattens |
| `src/scene/claymesh.ts` | 77 | The clay: a soft-edged block that flows into a cake, the lip splits |
| `src/scene/cakemesh.ts` | 82 | The cake: a turned profile; the dome flattens, cream oozes, the crumb creeps back |
| `src/scene/tvset.ts` | 95 | The TV tree classic set, copied in: a fine rounded case, bezel, screen, knobs |
| `src/scene/crtmesh.ts` | 293 | The CRT: the case folds and crumples, the tube implodes; shards, dust, chips, puff and flash |
| `src/scene/radiomesh.ts` | 254 | The radio: two shells that split and fold, grille, dial and label faces, the battery and its pop |
| `src/scene/phonemesh.ts` | 384 | The phone: a slab in a jig that bows and folds on a solved centre line; crack web, display, smoke |
| `src/scene/alarmmesh.ts` | 250 | The alarm clock: bells that flatten, a drum that squashes to a stadium, the dial, gears and the mainspring |
| `src/scene/toastermesh.ts` | 131 | The toaster: a chrome shell that folds, the lever knob, the crumb tray, crumbs and mica |
| `src/scene/keyboardmesh.ts` | 261 | The keyboard: a tilting case in two halves, 61 caps, switches, the caps that skid away |
| `src/scene/crumple.ts` | 65 | Shared fold tools: crumple noise, the fold wave, bent geometry, a fine rounded box |
| `src/scene/bits.ts` | 104 | Small flying bits: splinters, scraps, shards and dust, with a bounce and rest; a flat bit flies level; a sliding bit skids |
| `src/ui/bar.ts` | 94 | Bar spec: Thing tray, Reset, help, Dev rows; the stage label |
| `src/ui/swatches.ts` | 214 | Tray swatches drawn in a canvas |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Shadow | Lamp spot map, 2048 | Depth | Shadows of the press and the thing on the bed |
| Transmission | Three's own target | `MeshPhysicalMaterial` with transmission | The glass and its shards, the CRT glass shards and rim, only while that thing is on the bed |
| Main | Canvas | `MeshPhysicalMaterial` with colour, ORM and bump maps from `finish.ts` | The scene, ACES tone mapping |

### Uniforms

None.

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `pixelRatio` |
| Slow-frame step | None |
| Idle | The loop stops when the ram and the gauge needle are still |
| Reduced motion | The gauge needle is critically damped: no overshoot. No splinters or scraps fly; split pieces and the burst skin take their new shape at once. Glass shards, brick chunks, rubble and dust lie on the bed at once. The CRT bits lie on the bed at once; it shows no flash and no puff. The radio shells jump apart at once; its bits lie on the bed. The phone crack web and display bleed show whole, with no flicker; the battery swells at once, with no smoke or glow. The alarm clock glass and works lie on the bed at once. The toaster knob, tray and crumbs lie on the bed at once. The keyboard drops off its feet at once; its caps lie on the bed |
| Start-up | The PBR maps draw per pixel before the first frame (about 0.64 s); first frame about 1.4 s in the pane (2026-12-06), budget 3 s |
| Measured | 2026-12-06 in the pane: no frames while still; 375 x 812, 812 x 375 and 1280 x 800 frame the bed, the thing and the ram face; console clean but the favicon |

## State and storage

| Key | Holds |
|---|---|
| `stimming.press.thing` | The thing on the bed |
| `stimming.press.*` | Dev rows that persist |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js 0.170.0 | Library | MIT | Shell credits |

## Tests and QA

`tests/press-ram.test.mjs`: ram travel, the give, the stall, spring-back, can fold layout, wood cracks, pieces and kink, the ball spring-back, burst and squash bounds, the glass hold and shatter, the brick crack and crumble, the slug's smooth climb and its volume, the clay's soft climb, plan shape and volume, the cake's foam load and half spring-back, the CRT crack, hold, implosion and stall, the radio split, battery pop and stall, the phone crack and kink drops and stall, the alarm clock glass pop, spill and stall, the toaster buckle, snap, shot and stall, the keyboard feet snap, cap pops, crack and stall.

## Known issues

- No favicon yet: Tom runs `tools/favicons.mjs` (`stimming-x1vw`).
- Reduced motion is checked in the code only: the pane cannot emulate it.

## Legacy build

None.

## History

| | |
|---|---|
| Epic | `stimming-p0bu` |
| Menu tile | `stimming-x1vw`: Slate tile and icon (`shared/menu/icons/press.js`) |
| Plans | `docs/plans/press.md` |
| Version | None |
