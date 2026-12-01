# Train ride bake

Config-driven tools that bake a line's maps and data for the Train Ride engine (`../src/`).
`../tools/` holds the Swiss bake that made Train Ride's own files; these tools serve every new line.

## Run

Every tool runs from this folder with the line's bake folder, in this order:

```bash
python3 rail.py ../../benelux/bake
```

| Step | Tool | Writes |
|---|---|---|
| 1 | `rail.py` | `raw/rail.json`: rail ways and stations in the config's box |
| 2 | `track.py` | `raw/track.json`: the line through the station sequence |
| 3 | `grid.py` | `raw/grid.npz`, `raw/corridor.json`: the route grid and the download outlines |
| 4 | `heights.py` | `raw/dem/`: height squares from each source's WCS; with `track_profile`, 1 m squares along the track (`trackz.py`) |
| 5 | `osm.py` | `raw/osm/<layer>/`: places, water, waterways, bridges, roads, buildings |
| 6 | `fields.py fetch`, `sat.py fetch` | `raw/fields/`, `raw/sat/`: parcels and aerial photo squares |
| 7 | `route.py` | `route.png`, `route.json` |
| 8 | `roads.py`, then `near.py` (it grades the roads), `tunnels.py`, `shore.py`, `carpaths.py` | `roads.png`, `near.png`, `tunnels.json`, `shore.png`, `paths.bin` |
| 9 | `fields.py bake`, `woods.py`, `sat.py bake` | `fields.png`, `woods.png`, `sat-near.webp`, `sat-far.webp`; `route.json` gains `aer` |
| 10 | `buildings.py`, `line.py` | `buildings.bin` (`route.json` gains `bs`), `line.json` |
| 11 | `osm.py <bake> barriers gantries junctions stations`, then `walls.py`, `gantries.py`; with `track_profile`, `trench.py` | `walls.json`, `gantries.json`, `trench.json`; `ride.json` turns each on (`walls`, `gantries`, `trench`) |

The baked files go to the toy folder, the bake folder's parent. `ride.json` there is written by hand.

## Config

`<toy>/bake/config.json` holds the line: the projection (`crs`), the box, the station sequence (`seq`), the window side, and the sources for heights, parcels, woods and the aerial photo, each with its licence.

## Environment

Python 3 with numpy, scipy, Pillow, pyproj and rasterio, in a throwaway environment outside the repo (Tom, 2026-11-29).
Raw downloads go to `<toy>/bake/raw/` and stay out of git.

## Rules

- A tool reads only the config, `raw/` and the files earlier steps wrote.
- Each source keeps its licence in the config; each one gets a credit in the toy's `annex.json` and a row in `CREDITS.md`.
- The output formats are the engine's input: change one only with the engine.
