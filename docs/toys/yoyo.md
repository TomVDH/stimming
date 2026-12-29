# Yo-yo (`yoyo/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None |
| Motto | None |
| Shelf | Archive (Tom, 2026-12-06) |
| Stage | None |
| Series | None |
| Accent | `oklch(0.68 0.17 25)` |
| Sound | No |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

Archived and scrapped (Tom, 2026-12-06: "scrap this toy altogether -- archive"). It is unsupported and gets no more work.


Idea 301. Throw the yo-yo down, let it sleep, tug it home.
The pointer is the hand. The timing of the tug is the skill.

## Rules

- One visual change per step. Tom judges each step live (`docs/plans/band8-interactive.md`).
- No sound until Tom names each layer.

## Direction

- A close side view. The string comes down from the top of the frame. A warm room behind, out of focus (`docs/plans/band8-interactive.md`, section 4).
- A study at dusk: olive striped wallpaper, a window with town lights on the left, a sideboard with the one warm lamp on the right, a shelf, a print, a vase and a plant. No neon.
- The middle of the wall stays calm, so the string reads.
- A red lacquered yo-yo with brass pinstripes and rivets and an enamel face with three swirls. At speed the face smears into rings.
- A cartoon hand in a navy knit sleeve (Tom, 2026-12-06: "make it cartoon hand"): three chunky fingers and a thumb, soft puffy joins, rosy tips, no nails or creases. The back faces the viewer. The loop sits on the middle finger; the other two hang loose beside it, never folded, so it never reads as a rude sign.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/reference/bar.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | Axle (segments, keys 1 2): Fixed, Bearing; remembered in `stimming.yoyo.axle` |
| Actions | `Reset` (R): the yo-yo goes back to the hand |
| Slider | None |
| How to play | Drag down fast to throw; wait to let it sleep; flick up to tug; drag up slowly to wind a dead one; 1 2 for the axle; R to reset |
| Settings | Quality and Reset |
| Dev (`?dev`) | Axle: fixed and bearing spin life. Hand: throw speed, tug speed, throw power. Picture: exposure. Room: blur, fill. Camera: across, height, distance, lens |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | None |
| Drag | Moves the hand. Fast down throws. Fast up tugs a sleeper. Slow up winds a limp yo-yo. Sideways swings the string |
| Keys | 1, 2: Fixed, Bearing. R: reset |
| Wheel, pinch, tilt | None |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Scene |
| Tier | three.js |
| Libraries | three; addon `Pass` (`FullScreenQuad`) |
| Importmap | Word for word |
<!-- /gen:stack -->

A lacquered body and a room with depth need real 3D shading, so three.js 0.170 (`docs/stack.md`).

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `stage`, `pageReady`, `reduced`, `onReducedChange`, `whenVisible`, `pixelRatio`, `onQuality` |
| `shared/intro.js` | `intro` |
<!-- /gen:shared -->

Local copies of shared code: None.

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | 60 | The page |
| `src/main.ts` | 32 | Boot |
| `src/setup.ts` | 30 | Stage, renderer, intro |
| `src/state.ts` | 11 | Shared values |
| `src/loop.ts` | 24 | Frame loop |
| `src/view.ts` | 29 | Camera and size |
| `src/yoyo.ts` | 126 | Pure physics |
| `src/flick.ts` | 18 | Pure stroke speed |
| `src/input.ts` | 88 | Pointer: drag, throw, tug, wind |
| `src/rig.ts` | 59 | Joins physics and scene |
| `src/ui/bar.ts` | 66 | Bar and Dev rows |
| `src/scene/world.ts` | 45 | Near scene, camera, lights, reflections |
| `src/scene/room.ts` | 136 | The room |
| `src/scene/backdrop.ts` | 56 | Bakes and blurs the room |
| `src/scene/paint.ts` | 124 | Textures drawn in code |
| `src/scene/body.ts` | 105 | The yo-yo |
| `src/scene/hand.ts` | 115 | Hand, sleeve and string |
| `src/scene/skin.ts` | 64 | Pure surface nets for the hand |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Room (on size or Dev change only) | HalfFloat, half size, 4 samples | Standard and basic materials, one shadow | The sharp room |
| Lens (same times) | HalfFloat, half size | 160-tap disc blur, corner fall-off, static grain | The soft backdrop |
| Shadow | 1024 map | Key light, PCF | Hand and yo-yo shadows |
| Scene | Canvas | Standard and physical materials; ACES tone map | The backdrop, hand, string and yo-yo |

### Uniforms

| Uniform | Type | Meaning | Range or default |
|---|---|---|---|
| `radius` | vec2 | Lens disc radius in UV | `LENS.blur`, 0.013 of the height |

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `pixelRatio` |
| Slow-frame step | None |
| Idle | The loop stops when the pointer is up and the yo-yo is at rest |
| Reduced motion | The swing gets a softer kick and settles sooner |
| Start-up | Shell default; the hand skin, reflections and room bake build behind the intro |
| Measured | First frame about 0.3 s, in-app pane, local server, 2026-12-06. Frame rate: None |

## State and storage

| Key | Holds |
|---|---|
| `stimming.yoyo.axle` | The axle choice |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js 0.170.0 | Library | MIT | `CREDITS.md` |

## Tests and QA

`tests/yoyo-yoyo.test.mjs`: the down acceleration, the sleep, the tug limit, the wind and the stroke speed.
`tests/yoyo-skin.test.mjs`: the surface nets put a ball's vertices on it, facing outward.

## Known issues

- Scrapped after step 2; steps 3 and 4 never ran (`stimming-lpk4`).
- No favicon yet: `shared/favicons/yoyo.png` gives a 404 until Tom runs the favicon tool.
- No keyboard throw or tug.

## Legacy build

"None." Classic builds are gone (Tom, 2026-11-30).

## History

| | |
|---|---|
| Epic | `stimming-p0bu` |
| Plans | `docs/plans/band8-interactive.md` |
| Version | None |
