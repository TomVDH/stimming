# Border Run (`benelux/`)

Grensrit. Main shelf, number 87, toy version 1.5 (Tom, 2026-11-30: promoted); stage beta. Series Vistas.

## Idea

A window seat on the high-speed line south from Schiphol: the polders, the big rivers, the Kempen, Antwerp. Schiphol to Brussel-Zuid, 194.9 km, in two stages: Mechelen first, then Brussels (Tom, 2026-11-29). Brussels heights come from UrbIS (CC0); the stops in Brussels are Noord and Centraal, and the line ends at Zuid.

## Rules

- The page runs the Train Ride engine (`../trainride/dist/main.js`); this folder holds only the line's data, `ride.json` and the page.
- The folder name is the toy id: the bar name, the sheet, the sound switch, the settings and the favicon follow it.
- `trainride/bake/` bakes every map from `bake/config.json`; raw downloads stay in `bake/raw/`, out of git.
- The window is the one left of travel: southbound, it looks east. The west window needs the ride run north, or engine work (open).

## Files

| File | Role |
|---|---|
| `index.html` | The page: a copy of Train Ride's, its own names and stage class |
| `ride.json` | By hand: the terminus and the end, stops at Rotterdam and Antwerp, the plain stretch, the sound folder, walls and gantries on, the shed at Antwerpen-Centraal, the underground hall at Brussel-Centraal (`underground`), Brussels as a city (`cities`: a night glow on the sky; paving and track bed in place of meadow and farms), the train liveries, lit Dutch motorway stretches (`motorwayLit`, Dutch lamps where the NS runs), the railway mark on the pane (`train`: `ns` or `nmbs`; `?train=` overrides) |
| `route.json`, `route.png` | The line, stations, places; heights, water and towns |
| `near.png`, `shore.png`, `roads.png`, `fields.png`, `woods.png` | Fine heights, shore, roads, parcels, woods |
| `sat-near.webp`, `sat-far.webp` | The aerial photo, 12 m and 24 m columns |
| `buildings.bin`, `paths.bin`, `line.json`, `tunnels.json` | Houses, car paths, bridges and curvature, tunnels |
| `walls.json` | Noise walls from OSM in 4 m sections, 37 km; the road map carries each as a strip, so props keep off |
| `gantries.json` | Sign gantries: 39 from OSM, and 35 on the E19, 1 km and 500 m before each exit (`config.json` `gantry_roads`) |
| `annex.json` | The annex text and credits |
| `bake/config.json` | The line and its sources; `underground` keeps the tunnel through Brussel-Centraal; `buildings.cities` keeps Brussels' blocks, 186 to 196 km, as a city |

## Sources

| Layer | Netherlands | Flanders |
|---|---|---|
| Rail, stations, water, roads, buildings, places | OpenStreetMap | OpenStreetMap |
| Heights | AHN DTM, PDOK WCS, CC0 | DHMV II DTM, Digitaal Vlaanderen WCS; TAW less 2.33 m to NAP |
| Fields | BRP Gewaspercelen, PDOK, CC0 | Landbouwgebruikspercelen, Digitaal Vlaanderen |
| Woods | ESA WorldCover 2021, CC BY 4.0 | ESA WorldCover 2021, CC BY 4.0 |
| Aerial photo | PDOK Luchtfoto, CC BY 4.0 | Orthofotomozaïek zomer 2024, Digitaal Vlaanderen |

## Known issues

- The DHMV II squares hold no-data fill near 240 m under water; the bake drops values outside -20 to 80 m and spikes over 15 m.
- The last 3 km take the big-lake stretch look: the engine's loop blend assumes the line starts on a lake. Inside Brussels the aerial photo stays on.
- Schiphol and Rotterdam Blaak are underground but stand in the open; only Brussel-Centraal has its hall.
- Through trains really stop at Antwerpen-Centraal's level -2, underground; the ride stops them under the 1905 train shed, for the view (Tom, 2026-11-29).

## History

| | |
|---|---|
| Beans | `stimming-qvct` (the toy), `stimming-29lw` (the bake), `stimming-izlx` (the engine), `stimming-348v` (Brussel-Centraal underground), `stimming-tc8r` (Brussels as a city) |
