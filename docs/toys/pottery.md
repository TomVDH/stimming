# Pottery wheel (`pottery/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None yet |
| Motto | None yet |
| Shelf | Main, number 103, alpha, toy version 1.5 (Tom, 2026-12-07); on Slate |
| Stage | Alpha (Tom, 2026-12-07) |
| Series | None |
| Accent | `oklch(0.72 0.05 60)` |
| Sound | No |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

Idea 291. A lump of clay spins on a potter's wheel. Hold and drag up to pull the wall taller and thinner.
A drift off the centre line or a fast pull bends the clay off-centre, and the rim swings round with the wheel.
A tall, thin wall feeds its own wobble. A steady pull on the centre line takes the wobble out.
Past a limit the top flops over toward its lean and the wall sinks into a wet heap. A tap puts a fresh lump on the wheel.
The clay is wet grey with a film of slip; the fingers leave throwing rings where they pass.
A ruler stands beside the wheel. A pencil mark on it shows the tallest standing pot.

## Rules

- The toy shares no code with Lathe (`lathe/`).
- One visual change per step. Tom judges each step live (`docs/plans/pottery.md`).
- No sound until Tom names a sound layer.

## Direction

- Close 3D, a little from above. The clay fills the middle on a warm plain backdrop (Tom, 2026-12-06).
- A bright studio in soft daylight, wet clay. Not Lathe's dim workshop.
- A pale splash pan with a ring of wet slip, a slate cabinet, a warm grey wall and floor. The ruler clamps to the pan rim.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/reference/bar.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | None |
| Actions | `reset` (R): a fresh lump |
| Slider | None |
| How to play | HOLD + DRAG UP: pull the clay taller. TAP: fresh lump after a fold. ↑: hold to pull the clay taller. ← →: drift off the centre line. R: fresh lump |
| Settings | Quality, Reset |
| Dev (`?dev`) | Wheel: spin, run-up, run-down. Pull: strength, hand reach, thinnest wall. Wobble: safe drift, drift push, safe pull speed, yank push, growth, slenderness that starts it, centring, largest rim shift. Fold: flop and slump seconds, flop angle, heap height. Ruler: across, depth. Clay: ring depth, ring gap, wet shine, film roughness, body roughness. Light: key, fill, exposure. Camera: bearing, distance, height, look across, look-at height, lens, fit width, rise and step back with the clay |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Wakes the wheel. After a fold: a fresh lump |
| Drag | Up over the wall: pulls the clay taller and thinner. Off the centre line or fast: bends it off-centre. On the centre line: takes the wobble out. Down: nothing |
| Keys | ↑ held: the hand pulls foot to rim on the centre line, again and again, under the safe speed. ← or → held with it: the hand drifts off the centre line. R: a fresh lump |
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

A turned, lit, deforming mesh needs a real 3D scene; three.js is the lightest tier that draws it.

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `stage`, `pageReady`, `whenVisible`, `onReducedChange`, `reduced`, `onQuality`, `pixelRatio` |
| `shared/intro.js` | `intro` |
<!-- /gen:shared -->

Local copies of shared code: none.

## Files

<!-- gen:files -->
| File | Role |
|---|---|
| `index.html` | The page |
| `src/main.ts` | Boot |
| `src/setup.ts` | Stage, canvas, renderer, intro |
| `src/state.ts` | Values more than one module writes |
| `src/world.ts` | Scene, daylight, wheel head |
| `src/studio.ts` | Splash pan, slip ring, cabinet, floor, wall, fog |
| `src/clay.ts` | The clay wall and the pull (pure) |
| `src/pot.ts` | The turned mesh from the clay |
| `src/input.ts` | Pointer and arrow keys to hand |
| `src/view.ts` | Camera and canvas size |
| `src/loop.ts` | Frame loop and sleep |
| `src/ruler.ts` | Ruler and the best mark |
| `src/ui/bar.ts` | Bar spec |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Shadow | Shadow map, 2048 | three.js depth | The key light's soft shadow of the pot, ruler, pan and cabinet |
| Scene | Canvas | `MeshStandardMaterial`; pot and slip ring: `MeshPhysicalMaterial` with clearcoat, the pot patched by `onBeforeCompile` | Studio, brushed aluminium wheel head, pot and ruler, ACES tone map, fog |

### Uniforms

Pot material patch (`src/pot.ts`). Attributes `aWall` (height up the wall) and `aRing` (finger mark depth) feed it.

| Uniform | Type | Meaning | Range or default |
|---|---|---|---|
| `uSlope` | float | Ridge slope of the throwing rings | 0 to 1.5, 0.42 |
| `uGap` | float | Gap between rings, scene units | 0.015 to 0.15, 0.045 |

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `pixelRatio()` from the shell |
| Slow-frame step | None |
| Idle | The wheel runs down 60 s after the last input; the loop stops at rest |
| Reduced motion | The wheel turns only while the hand works, then runs down after 1.5 s |
| Start-up | Shell default |
| Measured | While pulling: 1.2 ms CPU a frame (median), 1.3 ms (95th), 56 fps in the pane. Bundle 32 KB. (2026-12-06) |

## State and storage

| Key | Holds |
|---|---|
| `stimming.pottery.best` | The best height, in scene units (30 cm each) |
| `stimming.pottery.*` | Dev rows (`?dev`) |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js 0.170.0 | Library | MIT | No |

## Tests and QA

`tests/pottery-clay.test.mjs`: the pull raises the wall, keeps the volume and keeps a thick foot. A push shifts the rim, a centred pull takes it back, only a tall thin wall feeds its wobble, and the rim shift has a limit. The fingers mark only the wall they pass. A rim past the limit folds the wall toward its lean; the fold sinks to a heap that takes no more pulls.

QA in the pane (2026-12-06): the keyboard pull raises the wall, ← → drift folds it, the loop stops asleep and while hidden, reduced motion stops the wheel after the pull, the console is clean but for the missing favicon.

## Known issues

- No favicon yet: Tom runs `tools/favicons.mjs`.

## Legacy build

None.

## History

| | |
|---|---|
| Epic | `stimming-p0bu` |
| Menu tile | `stimming-a6b7`: Slate tile and icon (`shared/menu/icons/pottery.js`) |
| Plans | `docs/plans/pottery.md` |
| Version | None |
