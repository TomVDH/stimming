# Carillon (`beiaard/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | Beiaard /bɛiˈjaːrt/ |
| Motto | None |
| Shelf | Lab, tag "Stimming Lab" |
| Stage | None |
| Series | Belgium |
| Accent | `oklch(0.76 0.12 75)` |
| Sound | Yes |
| Legacy build | No |
| Signed off | No |
<!-- /gen:identity -->

## Idea

The playing cabin of a belfry carillon. A hand strikes a wooden baton; its wire pulls a clapper, and one of 25 bronze bells rings in the frame above.
A dusk market square shows through the louvres. The stage is wordless.

## Rules

- The bell voice is the only sound layer. Add no other layer without Tom's yes.
- Big bells move slowly and ring long. Never speed them up.
- Nothing drifts. The loop runs only while a bell, a clapper or a baton moves.

## Direction

None yet. Tom has not judged the MVP.

## Controls

<!-- gen:bar -->
Bar: v3, from one `bar` spec.

| Slot | Holds |
|---|---|
| Top left (choice) | None |
| Bottom left (actions) | None |
| Bottom right (slider) | None |
| Key strip | `[press] ring`, `[drag] run`, `[Z-M Q-I] notes` |
| Settings | Quality |
| Dev (`?dev`) | None |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | A baton or a bell: rings that bell |
| Drag | Across the batons or the bells: rings each one the pointer enters; a fast hand strikes harder |
| Keys | `Z S X D C V G B H N J M` play C4 to B4; `Q 2 W 3 E R 5 T 6 Y 7 U I` play C5 to C6 |
| Wheel, pinch, tilt | None |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Sketch |
| Tier | Canvas 2D |
| Libraries | None |
| Importmap | Word for word |
<!-- /gen:stack -->

A fixed view of about 100 flat shapes needs no camera and no shader.

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `whenVisible`, `pageReady`, `stage`, `reduced`, `onReducedChange`, `audioKit`, `sound`, `fitCanvas`, `onQuality` |
| `shared/intro.js` | `intro` |
<!-- /gen:shared -->

Local copies of shared code: none.

## Files

<!-- gen:files -->
| File | Role |
|---|---|
| `index.html` | The page |
| `main.js` | Boot, layout, drawing, input, frame loop |
| `notes.js` | Pure logic: notes, bell sizes, partials, key map, baton row |
| `voice.js` | The bell voice |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Still | Offscreen canvas, on resize only | Canvas 2D | Sky, square, louvres, piers, cabin wall, oak frame, lamp light |
| Frame | Stage canvas | Canvas 2D | Copies the still, then draws wires, bells and batons |

### Uniforms

None.

## Sound

| | |
|---|---|
| Graph | `audioKit()` |
| Engine | Raw Web Audio |
| Voices | Bell: one strike makes five sine partials (hum 0.5, prime 1, minor tierce 1.2, quint 1.5, nominal 2). Each has its own level and decay. The ring time halves per octave up: the hum of C4 lasts 12 s, of C6 3 s. At most 32 voices; the oldest goes first. |
| Sleep | The context suspends 0.6 s after the last voice ends, and at once when the tab hides |

Tom has not heard the voice yet.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `fitCanvas`, shell defaults |
| Slow-frame step | None |
| Idle | The loop stops when every bell, clapper and baton is at rest |
| Reduced motion | The bell shiver is a quarter as wide and settles sooner |
| Start-up | Shell default |
| Measured | Not measured |

## State and storage

| Key | Holds |
|---|---|
| `stimming.beiaard.sound` | Sound on or off |

## Attributions

None. The picture and the voice are procedural.

## Tests and QA

- `tests/beiaard-notes.test.mjs`: pitches, partials, decay order, key map, baton hit test.
- `?qa` puts the state on `globalThis.__beiaard` for a pane check.

## Known issues

- No menu icon, still or favicon. The page logs one 404 for `shared/favicons/beiaard.png`.
- The first touch on a phone is silent: the shell wakes audio when the finger lifts.
- At 375 px the natural batons are 23 px wide, under the 34 px touch target.
- Reduced motion is checked in code only; the pane cannot emulate it.

## Legacy build

None.

## History

| | |
|---|---|
| Epic | None; feature bean `stimming-c5az` |
| Plans | None |
| Version | None |
