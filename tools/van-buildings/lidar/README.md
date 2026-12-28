# LiDAR 2022 → LoD2 buildings

City of Vancouver LiDAR 2022 is the best open path to a *correct* Downtown
Vancouver model: real heights and roof shapes, not the flat extrusions of the
OSM run.

## The data

- **Coverage:** City of Vancouver + UBC Endowment Lands, 134 km², 181 tiles on a
  1 km grid. Downtown overlaps **18 tiles**.
- **Format:** zipped LAS files; tiles are named `easting_northing` in UTM Zone 10N.
- **Density / accuracy:** ~49 points/m², 0.081 m vertical (95%).
- **CRS:** UTM Zone 10N, NAD83(CSRS) 4.0.0.BC.1.GVRD horizontal; CGVD28GVRD
  vertical (Metro Vancouver geoid). The portal's tile index is WGS 84.
- **Classification:** `2` ground, `3` low vegetation, `5` high vegetation,
  `6` buildings, `9` water, `12` noise.
- **Licence:** Open Government Licence - Vancouver.

## Workflow

Three steps: list tiles → download through a browser → build the GLB.

### 1. List the tiles

```sh
node tools/van-buildings/lidar/tiles.mjs --bbox 49.274,-123.146,49.296,-123.095 --out tiles.json
```

Prints the 18 Downtown tiles and their URLs.

### 2. Download through a browser

The tile host sits behind Cloudflare bot protection and returns `403` to
scripted requests, so the zips must be saved through a browser (we do not bypass
it). Unzip them into a folder, e.g. `tools/van-buildings/lidar/tiles/`.

### 3. Build footprints + GLB

```sh
cd tools/van-buildings/lidar

# One-time: set up the venv (numpy, laspy, lazrs, pyproj, mapbox-earcut)
uv venv .venv
uv pip install --python .venv/bin/python numpy laspy lazrs pyproj mapbox-earcut

# OSM footprints for the area (WGS 84 GeoJSON)
node footprints.mjs --bbox 49.274,-123.146,49.296,-123.095 --out footprints-downtown.geojson

# Reconstruct and write the GLB
.venv/bin/python build.py --tiles tiles --footprints footprints-downtown.geojson --out out/downtown-lidar.glb
```

`build.py` filters the building/ground classes, reduces each building's points
to its roof surface, fits roof planes, and emits flat / gabled / hipped roofs
over near-rectangular footprints (flat otherwise).

## How it decides

- **Ground** = 20th percentile of ground-classified points inside the footprint.
- **Height** = 98th-percentile roof-surface elevation minus ground.
- **Roof shape:** the top surface (max z per 1.5 m cell) is plane-fitted; a
  flat top becomes a flat roof, two opposite-sloped planes a gable (or hip when
  the footprint is near-square). Non-rectangular footprints stay flat.

## Notes and limits

- Loading whole tiles holds the filtered points in memory; for very large areas
  pass `--sample N` to keep every Nth point.
- Terrain is not modelled: each building sits on its own ground elevation
  (bases at local `y=0`), so relative heights are correct but the ground is flat.
- The roof is a simple prismatic approximation, not a full reconstruction of
  parapets, dormers, overhangs or chimneys.

## Tests

```sh
.venv/bin/python test_build.py
```

Generates a synthetic LAS tile (one flat, one gabled building) and matching
GeoJSON, runs the pipeline end-to-end, and checks the GLB structure, heights and
roof classification. The emitted GLB also passes the Khronos glTF Validator.
