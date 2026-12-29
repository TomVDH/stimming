<!--
Toy doc. Rules: docs/plans/toy-docs.md. Prose: ASD-STE100, double density. No em dashes.
-->

# Lonely light (`crossroads/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None yet (Tom sets it) |
| Motto | None yet (Tom sets it) |
| Shelf | Main, number 105, concept, toy version 1.5 (Tom, 2026-12-07); on Slate |
| Stage | Concept (Tom, 2026-12-07) |
| Series | None |
| Accent | `oklch(0.80 0.16 70)`, signal amber |
| Sound | No |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

Idea 385, group C. Bean `stimming-eaqa`. Plan: [crossroads.md](../plans/crossroads.md).
One old traffic signal on a pole at an empty Flemish polder crossroads at night. It runs its cycle for nobody.
The hand walks round the pole and up to the lamps. "Lonely light" is a working name.

## Rules

- One signal head on one pole. It faces the approach road along +z.
- Flemish livery: the pole has black and yellow bands of 30 cm; the black backplate has a yellow border. Wallonia uses red and white.
- The pole stands on the right-hand verge of road A (along z), 1 m before road B (along x).
- Ditches stop 7 m short of the junction; the roads cross them on culverts.
- Belgian sequence: green 20 s, amber 3 s, red 25 s. Red and amber never show together.
- From 00:00 to 06:00 the amber lamp blinks, 1 s period.
- Filament lamps: a lamp fades on and off with a 25 ms time constant.
- The signal clock stops while the tab is hidden.
- A lens has diamond knurls in the centre and stepped rings outside.
- A lens is thick ribbed pressed glass: deep colour, 70 percent transmission, 30 mm optical thickness, slight dispersion. Its 16 mm edge shows inside the door. The bowl, the bulb and the filament sit behind it, dim through the glass.
- Every head carries its hardware: a flange and two bolts at each section joint, ribs down the back, a pipe fitting on top, a wing-nut latch on each door, a lens retaining ring with four screws, a visor collar and a rolled visor lip.
- A mast arm tapers and rises 0.1 m to a capped tip. A flange plate with two gussets and six bolts holds it to a pole bracket. A tie rod with a clevis at each end holds it up. Each head hangs from a clamp-on bracket; its cable leaves the arm in a drip loop.
- A pole stands on a concrete footing and a square base plate: four anchor bolts with washers and nuts, a weld at the root, a handhole cover with two screws on the far side. Span poles carry clamp bands with eye bolts and a guy wire to a ground anchor, in a yellow guard sleeve.
- A backplate is a sheet with a bevelled face; its edge folds back 22 mm into a stiffening return. Span heads carry no backplate.
- The filament is the brightest thing in the scene. The bloom catches it.
- The lamp glow is a screen shader, not a card: a bright core round the lens in the beam, a wide soft halo. No streaks or rays (Tom, 2026-12-06). The housing and the visor hide it: nineteen rays per lens test what is in view. The seen share eases over 60 ms. The glow uses the camera of the current frame.
- Keep it apart from Green wave and Crossing button.

## Direction

- Tom, 2026-12-06: "one high fidelity traffic light in a small or rural or abandoned crossroads somewhere".
- Place: a Flemish polder crossroads. It opens wide; the hand walks up to the lens.
- Tom, 2026-12-06: "bloom is way too strong and obnoxious -- just put it in model viewer for now". The page opens as a model viewer: the signal alone on a studio stage. `?scene` shows the crossroads.
- Bloom stays a trace: strength 0.22, threshold 2.2, no lens dirt.
- Tom, 2026-12-06: "do some serious PBR and high fidelity photo passes". The studio has three softboxes for reflections and one shadow key. Paint carries dust streaks, dirt and orange peel under a thin clear coat; zinc shows spangle; border sheeting has a prism relief; lens glass has dust. Colours and finishes follow a Gemini web search of photos and specs (2026-12-06).
- The viewer shoots like a street photographer: a 24 degree lens from 6.2 m. Grain 2.5 percent, vignette 0.2, faint fringes.
- Tom, 2026-12-06: "go ahead with the regional variants for now -- incl their unique lens patterns". Tom, 2026-12-06: "can we get some more light nationalities -- china -- other". Tom, 2026-12-06: "all of them" (13 more; facts from a Gemini search, 2026-12-06). The Signal tray holds 25 lights:

| Light | Mount | Head | Lens | Sequence and extras |
|---|---|---|---|---|
| Belgian | Side of a pole, yellow and black bands | Dark grey, 200 mm, hoods, black board with a yellow border | Filament lamps, prism glass with diamond knurls | Green, amber, red; amber blinks at night |
| Dutch | Side of a pole: black foot, white and black 15 cm bands from 0.6 to 2.1 m, grey above | Black doors on a light grey shell, 200 mm, black board with a white edge | Smoked Fresnel: no LED dots show | Green, amber, red; 24 white dots round the red lamp go out as the wait runs down |
| British | Side of a Dark Admiralty Grey pole | Black, 200 mm, black board with a white border | Fresnel rings | Red and amber for 2 s before green; no night blink |
| Vancouver | Galvanised mast arm | Black, 300 mm, tunnel visors, black board with a 75 mm fluorescent yellow border | Clear Fresnel lenses: dark lamps look silver | The green flashes: a crossing on a button |
| Japanese | Galvanised mast arm; a drop pipe and twin level pipes clamp the head | Flat signal-grey case, 250 mm, no visors | A smoked cell diffuser; the go lamp is cyan: the bluest green the rules allow (ao) | Green, yellow, red, left to right |
| Taiwanese | Galvanised mast arm | Deep green, 300 mm, across the road | Smoked lens over LEDs in a square grid | A red or green countdown left of the red lamp |
| Texan | Span wire with a tether wire below | Yellow, 300 mm, tunnel visors; a four-section turn head beside the through head | LEDs in rings | Green arrow, yellow arrow, then a flashing yellow arrow beside the through green |
| Russian | Side of a galvanised pole | Black, 300 mm, long visors, a white screen with a thin black edge | LEDs in a hex grid | Green flashes three times; red and yellow before green; a countdown beside the head |
| Chinese | Light grey mast arm | Black, 300 mm, level heads: a left arrow head beside the through head; a countdown at the end | LEDs in a hex grid; the arrow is drawn in LEDs | Through green flashes three times, then amber; the left arrow runs while the through lamp is red |
| Korean | Galvanised mast arm | Black, 300 mm, one level head of four lamps | Smoked Fresnel | Red, amber, left arrow, green, left to right; straight first, then the arrow with red; amber ends each |
| German | Side of a galvanised pole | Black, 200 mm, no board; a green arrow plate beside the red | Smoked Fresnel | Red and amber together for one second; the plate allows a right turn on red |
| French | Side of an anthracite pole | Black, 200 mm, hoods, no board; a 90 mm repeater at eye level | Clear Fresnel | Green, amber, red; red and amber never show together |
| Austrian | Side of an anthracite pole | Black, 200 mm, hoods, black board with a thin white edge | Smoked Fresnel | The green flashes four times before amber; red and amber for 2 s |
| Swiss | Side of a galvanised pole | Black, 200 mm, tunnel visors, black board with a thin yellow edge | Smoked Fresnel | Red and amber for 2 s; amber blinks at night |
| Irish | Side of a black pole | Black, 200 mm, black board with a white edge | Fresnel | Red goes straight to green |
| Hong Kong | Side of a galvanised pole; a yellow push-button box | Black, 200 mm, black board with a white edge | Fresnel | Red and amber for 2 s |
| Mexico City | Galvanised mast arm | Black, 300 mm, a plain black board | LEDs in a square grid | Green, amber, red; amber blinks late at night |
| Toronto | Galvanised mast arm | Yellow, 300 mm, tunnel visors, black board with a yellow edge | Fresnel | A flashing green ball opens the green: a protected left turn |
| Quebec | Galvanised mast arm | Black, 300 mm, one level head, a plain black board | Shaped lamps: square red, diamond amber, round green, square red | For colour-blind drivers; both reds light together |
| Akureyri | Side of a grey pole | Black, 200 mm, hoods | The red lamp is a heart (since 2008) | Red and amber before green |
| Sydney | Galvanised mast arm | Black, 300 mm, tunnel visors, black board with a white edge; a right-turn arrow head | Fresnel; arrows on the turn head | A leading green arrow; the red arrow shows with amber and red and bans the turn; amber 4 s |
| Spanish | Side of an anthracite pole | Anthracite, 200 mm, a plain black board; a 100 mm repeater lower on the pole | Fresnel | Red goes straight to green; amber blinks at night |
| Hanoi | Side of a galvanised pole | Black, 300 mm | LEDs in rings | A large countdown, red in the red, green in the green |
| Delhi | Side of a black and yellow banded pole | Black, 200 mm, hoods, a yellow board | LEDs in a hex grid | A larger countdown; amber blinks at night |
| Brussels tram | Side of a galvanised pole | Black, 200 mm | White bars on black: level bar, dot, upright bar | The upright bar goes, the dot prepares, the level bar stops |

- ID plates at eye height on the main pole: Belgian `K 214` black on yellow, Dutch `VRI 102 / 02`, British `J 1734 / P3` black on yellow, Russian a stencilled `№ 47`. The numbers are made up.
- `?region=<id>` opens one light without changing the stored pick: `be`, `nl`, `uk`, `van`, `jp`, `tw`, `tx`, `ru`, `cn`, `kr`, `de`, `fr`, `at`, `ch`, `ie`, `hk`, `mx`, `on`, `qc`, `is`, `au`, `es`, `vn`, `in`, `tram`.
- Weather, Fog and Hour sliders; a rare car. Plan steps 2 to 7 add them.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/reference/bar.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | Signal: a ribbon tray of the regional lights. The pick persists. |
| Actions | None |
| Slider | None |
| How to play | The controls in caps |
| Settings | Quality and Reset (Reset returns to the wide view) |
| Dev (`?dev`) | Lamps (with LED board), Signal (phase lengths, hour), Glow, Picture, Camera |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Nothing yet |
| Drag | Walks round the pole and up or down |
| Keys | Arrows turn; plus and minus walk in and out |
| Wheel, pinch, tilt | Wheel and pinch walk in and out, 1 m to 45 m |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Scene |
| Tier | three.js |
| Libraries | three; three/addons RoomEnvironment, RoundedBoxGeometry, EffectComposer, RenderPass, UnrealBloomPass, OutputPass |
| Importmap | Word for word |
<!-- /gen:stack -->

A camera moves round lit 3D objects, so the Scene type fits (`docs/stack.md`).

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `stage`, `pageReady`, `whenVisible`, `onReducedChange`, `reduced`, `pixelRatio`, `onQuality` |
| `shared/intro.js` | `intro` |
| `shared/three-post.js` | `bloomPass` |
| `shared/flashguard-three.js` | The bloom flash guard |
<!-- /gen:shared -->

None copied.

## Files

<!-- gen:files -->
| File | Role |
|---|---|
| `index.html` | The page |
| `src/main.ts` | Boot |
| `src/setup.ts` | Stage, canvas, renderer, intro |
| `src/state.ts` | Shared values |
| `src/clock.ts` | The signal clock; it stops while hidden |
| `src/signal.ts` | Each region's program: phases, blinks, the night blink, the countdown. Pure |
| `src/world.ts` | Scene, camera, light; the viewer stage with a softbox environment and a shadow key, or the night (`?scene`) |
| `src/place.ts` | Roads, paint, verges, ditches and water, poplars, fields, the far farm |
| `src/regions.ts` | One spec per regional light: mount, heads, sections, source, lens pattern, housing, visor, backplate, pole, colours. Data only |
| `src/surface.ts` | Tiling surface maps: paint grime and orange peel, zinc spangle, microprism sheeting, dust on glass |
| `src/lens.ts` | Lens patterns: relief normal maps, lit-face maps, LED boards, arrow masks |
| `src/head.ts` | Builds a region's rig from its spec: pole, mast arm or span wire, heads; per lamp: reflector, bulb and filament or LED board, glass, visor, road light; the countdown |
| `src/flare.ts` | The glow pass: a core and a halo per lamp; occlusion by raycast |
| `src/view.ts` | The orbit camera and the canvas size |
| `src/input.ts` | Drag, wheel, pinch, keys |
| `src/loop.ts` | The frame loop and the lamp-change timer |
| `src/post.ts` | The post chain: bloom, flare, tone mapping, the photo pass |
| `src/photo.ts` | The photo pass: film grain, vignette, colour fringes |
| `src/ui/bar.ts` | The bar spec |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Shadow | 2048 map, soft PCF | The studio key, its box on the head | Visors on lenses, heads on boards |
| Scene | Float target, 4 samples | Physical paint with grime, peel and clear coat; spangled zinc; prism sheeting; transmissive lenses with dust | The whole picture |
| Bloom | Half or full size | `bloomPass()`: soft knee, lens dirt, warm halation | Glow round lit glass and filaments |
| Flare | Screen | `flarePass` (`src/flare.ts`) | A core and a halo per lamp, scaled by the share of the lens in view |
| Output | Float target | OutputPass, ACES | Tone mapping and colour space |
| Photo | Screen | `photoPass` (`src/photo.ts`) | Grain in the mid tones, a vignette, red and blue fringes at the edges. The grain moves only when a frame draws |

### Uniforms

`flarePass`: `uPos[3]` (screen x, y, lens size), `uCol[3]`, `uK[3]` (core, halo), `uAspect`. Dev rows tune lamp glow, glow in the air, road light, visor, reflector, filament, glow core, bloom and lens dirt.

## Sound

None. Each sound layer waits for Tom to name it.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `pixelRatio()` |
| Slow-frame step | None |
| Idle | The loop stops 300 ms after the last input, camera move or lamp fade. A timer wakes it at the next lamp change. |
| Reduced motion | The camera snaps to its goal |
| Start-up | Shell default |
| Measured | Not yet |

## State and storage

| Key | Holds |
|---|---|
| `stimming.crossroads.*` | Dev rows that persist |
| `stimming.crossroads.region` | The picked regional light |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js | Library | MIT | Shell |

## Tests and QA

`tests/crossroads-signal.test.mjs`: the sequence, the night blink, the next lamp change; British red and amber, the Russian green flash, the countdown, the Texan arrows, the next change in every region.

## Menu icon

- On the Slate (Tom, 2026-12-06: "Yes, make it live"; `stimming-aybs`).
- Round 1: `icons/spike-crossroads-1.html`. A, shaded object: one lens in its door, with diamond knurls, two stepped rings, a hood, two hinges and a wing nut. D, isometric block: the same door as a block at 30 degrees. Tom picked A: "A is good".
- A is on the menu (`shared/menu/icons/crossroads.js`). Amber burns at rest. Each visit turns the lamp green, then red. The glint moves against the pointer.

## Known issues

- No favicon yet: Tom runs `tools/favicons.mjs`.
- The first frame comes late in a hidden pane: timers slow down there.

## Legacy build

None. Classic builds are gone (Tom, 2026-11-30).

## History

| | |
|---|---|
| Epic | `stimming-p0bu` |
| Plans | `docs/plans/crossroads.md` |
| Version | None |
