# Downtown Vancouver building lift

Builds one GLB of Downtown Vancouver building volumes from OpenStreetMap footprints.

## Not Google Maps geometry

This tool does **not** capture or extract geometry from Google Maps. Google's
[Map Tiles API policies](https://developers.google.com/maps/documentation/tile/policies)
prohibit exporting, extracting or scraping Google Maps Content, bulk tile downloads,
and building 3D models from it. The same restrictions cover the consumer Google Maps
web view and the Photorealistic 3D Tiles API. If you need Google's photogrammetry,
use the official tiles in a 3D Tiles renderer for on-screen visualization, and talk
to Google about a licence if you need exported models.

The geometry here comes from OpenStreetMap (ODbL 1.0). It is a clean low-poly model
of footprints and heights, not a textured photogrammetry mesh.

## Usage

```sh
npm ci   # once; the script uses the repo's three package for triangulation
node tools/van-buildings/lift.mjs
```

Default output: `tools/van-buildings/out/downtown-vancouver-buildings.glb`.
The default area is roughly 49.274–49.296 N, 123.146–123.095 W: the West End,
Coal Harbour, Yaletown, Gastown, Chinatown and the downtown core.

Other examples:

```sh
# Quick smaller test area (False Creek north shore)
node tools/van-buildings/lift.mjs --bbox 49.2740,-123.1250,49.2780,-123.1150 --out /tmp/yaletown.glb

# Fetch once, save the raw Overpass JSON, then rebuild offline
node tools/van-buildings/lift.mjs --save-json /tmp/van-osm.json --out /tmp/van.glb
node tools/van-buildings/lift.mjs --input /tmp/van-osm.json --out /tmp/van.glb

# Different failover list
node tools/van-buildings/lift.mjs --endpoint https://overpass-api.de/api/interpreter
```

## Options

| Option | Meaning |
|---|---|
| `--bbox S,W,N,E` | Area in south,west,north,east degrees. |
| `--out PATH` | Output `.glb` path. |
| `--input PATH` | Read a saved Overpass JSON response instead of fetching. |
| `--save-json PATH` | Also save the raw Overpass JSON response. |
| `--endpoint URL` | Overpass endpoint; repeat to replace the default failover list. |
| `--level-height N` | Metres per level for `building:levels` (default `3.2`). |
| `--default-height N` | Metres when neither height nor levels exist (default `8`). |
| `--limit N` | Build at most N footprints. |
| `--help` | Print usage. |

Fetching tries Overpass endpoints in order and cycles the list up to three rounds
if they are busy or return an error.

## What goes into the model

- Building ways and multipolygon building relations, including courtyards (inner rings).
- **Height**, in order:
  1. `height` or `building:height` (supports `m`, `ft`, `in`, and apostrophe/quote feet and inches);
  2. `(building:levels + roof:levels) * --level-height + 1 m`;
  3. `--default-height`.
- **Base height** from `min_height` or `building:min_level`, so overhangs stay raised.
- **Colours** from `building:colour` when it is a hex value or a common colour name,
  otherwise a palette by `building` type; `roof:colour` colours the roof.
- Every building is a separate mesh/node, named with its OSM name/address and tagged
  with extras such as `osm`, `height_m`, `height_source`, `building:levels` and `wikidata`.
- Walls, flat roofs and bottoms are closed solids with flat normals and no textures.

Output coordinates are local tangent-plane metres with the origin at the bbox centre:
`+X` east, `+Y` up, `+Z` south. The origin, bbox and attribution are repeated in the
scene root's `extras`.

## Limitations

- Flat-topped extrusions only. Roof shapes such as gables and domes, balconies,
  overhangs, facade detail and terrain are not modelled.
- OSM height data is volunteer-contributed. Untagged buildings fall back to 8 m
  (or `--default-height`); `building:levels` is an estimate, not a survey.
- The default run on 2026-12-25 produced about 2,600 buildings, 90,000 triangles
  and a 9.5 MB GLB. Actual counts move as OSM changes.

## Attribution

Data © OpenStreetMap contributors, available under the
[Open Database License (ODbL) 1.0](https://www.openstreetmap.org/copyright).
Keep the attribution with the GLB and any derived work. The script also writes
it into the glTF `asset.copyright` and extras.

## Tests

```sh
node --test tools/van-buildings/test.mjs
```

The tests cover unit parsing, height fallback, relation stitching, concave
footprints, courtyard holes, lowered bases and GLB structure. The generated GLB
also passes the Khronos glTF Validator with zero errors or warnings.
