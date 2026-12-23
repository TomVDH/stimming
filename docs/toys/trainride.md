# Train Ride (`trainride/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | Treinrit /ˈtrɛinˌrɪt/ |
| Motto | Watching the world go by is the itinerary. |
| Shelf | Main, number 41 |
| Stage | None (Tom, 2026-11-30: no longer beta) |
| Series | Vistas (`vistas`, Vergezichten) |
| Accent | `oklch(0.52 0.21 29)` |
| Sound | Yes |
| Legacy build | No |
| Signed off | Yes (Tom, 2026-11-30) |
<!-- /gen:identity -->

| | |
|---|---|
| Size | S tier (Tom, 2026-11-28): up to 10 MB |

### What ships (measured 2026-11-28)

| Part | Size | Loads |
|---|---|---|
| `index.html`, `dist/main.js` | 0.01 MB, 0.40 MB | Always |
| Maps: `woods.png`, `sat-far.webp`, `fields.png`, `route.png`, `sat-near.webp`, `near.png`, `roads.png`, `shore.png` | 5.66 MB | Always |
| Data: `buildings.bin`, `paths.bin`, `line.json`, `route.json`, `tunnels.json`, `annex.json` | 0.15 MB | Always |
| `sound/*.mp3`, nine clips plus the optional cabin trial | 1.40 MB + 445 kB for the trial | Only when sound is on |
| Shared modules (`stim`, `intro`, `signal`, `glassrain`, `water`, `bokeh`, `access`, `favicon`) | 0.27 MB | Always |
| Total | 7.8 MB; 6.5 MB muted | |

Not counted: three.js and culori from the CDN. Not fetched by the page: `dev/` (2.6 MB of QA stills and plans) and `tools/` (the bake scripts).

## Idea

A seat by the train window on the lakeside line south from Zürich Hauptbahnhof, 71.6 km, baked from real maps. Lean to the glass, look along the valley, change the weather and the time of day.

## Rules

- `tools/` bakes the maps and the data. The page reads only what the bake writes, plus `ride.json`.
- The engine names no place. Every fact about this line sits in the data files and `ride.json`.
- `dev/` holds QA stills and plans. The page never fetches it.

## Direction

To write.

## Controls

`L` opens Route. The schematic follows the baked track curvature. The strip shows distance, speed and the next stop. Drag it, use the arrow keys or pick one of the four scenic bookmarks in `ride.json`. Cinema (`C`) hides the controls until a tap, `C` or Escape.

`B` folds the table down or up. Tap the bulb for the reading light or the printed ticket to inspect it. Tap the cup to ripple the coffee. Reduced motion stops the slosh.

Click the glass to lean in or sit back. Drag to look along the line. `O` opens the upper pane, `W` changes weather, `T` changes the hour and `E` toggles express.

Model bench: `?sheet` shows one recurring object at a time, like City lab. Rows: Kind, Variant, Instance, Light, Turn, Swing. `?sheet=<kind>` opens one kind. Border Run has the same bench.

QA: `?still` holds our train; `&oppat=-60` parks the oncoming train beside the window.

Train Ride uses simpler trees beyond 230 m from the track. Add `&fulltrees` to a fixed `?still&x=48200` view to compare. The model bench uses full trees. Car batches skip road runs outside the body and light ranges.

## Renderer and libraries

- Stack type: Scene. three.js 0.170 on WebGL2, from the importmap.
- three.js addons: `EffectComposer`, `Pass`, `FullScreenQuad`, `ShaderPass`, `OutputPass`.
- Strict TypeScript in `src/`, bundled by esbuild to `dist/main.js` (`tools/build.mjs`). The module map: `src/README.md`.

## Shared modules

| Module | Use |
|---|---|
| `stim.js` | The shell, staged loading, visibility, reduced motion, quality, pixel ratio, the audio kit |
| `intro.js` | The intro |
| `wetglass-sim.js` | Simulated drops, trails and refraction on the pane by default |
| `glassrain.js` | Analytic drops and runs for comparison with `?pane=analytic` |
| `water.js` | The lake surface |
| `bokeh.js` | The fogged pane's bokeh |

## Files

| File | Role |
|---|---|
| `index.html` | The page: markup, styles, the importmap, and the bundle `dist/main.js` |
| `src/` | The TypeScript source, 42 modules in load order: `src/README.md` |
| `tsconfig.json` | Strict type check for `src/` |
| `ride.json` | By hand: station kinds, the terminus and the end, the start, the stretches, city lights, cities along the line (`cities`: a night sky glow and city ground; none here), light sectors, the motorway, the ferry |
| `route.json`, `route.png` | The line, the stations, the places; heights, lakes and towns |
| `near.png`, `shore.png`, `roads.png`, `fields.png`, `woods.png` | Fine heights, shore distance, roads, parcels, woods beside the line |
| `sat-near.webp`, `sat-far.webp` | The aerial photo, near and far |
| `buildings.bin`, `paths.bin`, `line.json`, `tunnels.json` | OSM houses, car paths, bridges and curvature, tunnels |
| `annex.json` | The annex text and credits |
| `sound/*.mp3` | The cabin recording, the pass-by, the horn |
| `tools/` | The bake; never loaded |
| `dev/` | QA stills and plans; never loaded |

## Render pipeline

| Pass | Target | Does |
|---|---|---|
| Outside | `outRT`, half float, 4x MSAA, colour only | The valley, the line, stations, life and rain in the air |
| Bokeh | `ds4RT`, `ds8RT`, `bokRT` | Only while the pane holds fog: the outside at a quarter and an eighth, gathered into discs |
| Cabin reflection | A cube target | Baked again when day and night move on |
| Scene pass | Its own 4x MSAA target | The window, its frame and the glass shader, which samples the outside |
| Glow | Quarter size | A bright pass, blurred twice, added back |
| Grade, output | Plain composer targets | Tint, vignette, grain; ACES and sRGB |

## Sound

The automatic pass-by and station cues omit the horn. The recording is available in the Dev mixer for manual playback.

`?cabin` blends a stereo passenger recording with the running noise from 6 to 22 m/s. Below that range the original mix carries the ride. The stereo loop holds its pitch. Use `?cabin&dev` to solo or adjust Cabin stereo. Omit `cabin` to hear the original mix.

## Quality and performance

To write.

## State and storage

To write.

## Attributions

To write.

## Tests and QA

To write.

## Known issues

- No first frame in headless Chromium on D3D11; Subway's loop fix is not tried here: `stimming-nh74`.

## Legacy build

None.

## History

| | |
|---|---|
| Beans | `stimming-1bwk` (Signal bar redo), `stimming-b2xu` (S tier) |
