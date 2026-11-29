# Train Ride (`trainride/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | Treinrit /ˈtrɛinˌrɪt/ |
| Motto | Nowhere to be, moving anyway |
| Shelf | Main, number 41 |
| Stage | Beta |
| Series | Vistas (`vistas`, Vergezichten) |
| Accent | `oklch(0.52 0.21 29)` |
| Sound | Yes |
| Legacy build | No |
| Signed off | No |
<!-- /gen:identity -->

| | |
|---|---|
| Size | S tier (Tom, 2026-11-28): up to 10 MB |

### What ships (measured 2026-11-28)

| Part | Size | Loads |
|---|---|---|
| `index.html` | 0.37 MB | Always |
| Maps: `woods.png`, `sat-far.webp`, `fields.png`, `route.png`, `sat-near.webp`, `near.png`, `roads.png`, `shore.png` | 5.66 MB | Always |
| Data: `buildings.bin`, `paths.bin`, `line.json`, `route.json`, `tunnels.json`, `annex.json` | 0.15 MB | Always |
| `sound/*.mp3`, eight clips, the horn among them | 1.40 MB | Only when sound is on |
| Shared modules (`stim`, `intro`, `signal`, `glassrain`, `water`, `bokeh`, `access`, `favicon`) | 0.27 MB | Always |
| Total | 7.8 MB; 6.5 MB muted | |

Not counted: three.js and culori from the CDN. Not fetched by the page: `dev/` (2.6 MB of QA stills and plans) and `tools/` (the bake scripts).

## Idea

A seat by the train window on the lakeside line south from Zürich Hauptbahnhof, 71.6 km, baked from real maps. Lean to the glass, look along the valley, change the weather and the time of day.

## Rules

- `tools/` bakes the maps and the data. The page reads only what the bake writes.
- `dev/` holds QA stills and plans. The page never fetches it.

## Direction

To write.

## Controls

To write.

## Renderer and libraries

To write.

## Shared modules

To write.

## Files

To write.

## Render pipeline

To write.

## Sound

To write.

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
