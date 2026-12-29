# East Van: credits

Every asset that is not written for this toy has a row here.

The Drive's bake pipeline is retired. Its scripts and raw inputs were removed; the paths below identify the original sources of the baked data still used by the toy.

## City data: the Drive

Contains information licensed under the [Open Government Licence – Vancouver](https://opendata.vancouver.ca/pages/licence/) (version 1.0).

All five extracts cover 170 m around Commercial Drive and East 4th Avenue.
The retired pipeline baked these extracts into `eastvan/data/drive.json`, the file the page loads.

| File | Source | Author | Licence | Fetched |
|---|---|---|---|---|
| `bake/raw/footprints.geojson` | <https://opendata.vancouver.ca/explore/dataset/building-footprints-2009/> | City of Vancouver | Open Government Licence – Vancouver 1.0 | 2026-11-10 |
| `bake/raw/parcels.geojson` | <https://opendata.vancouver.ca/explore/dataset/property-parcel-polygons/> | City of Vancouver | Open Government Licence – Vancouver 1.0 | 2026-11-10 |
| `bake/raw/trees.geojson` | <https://opendata.vancouver.ca/explore/dataset/public-trees/> | City of Vancouver | Open Government Licence – Vancouver 1.0 | 2026-11-10 |
| `bake/raw/poles.geojson` | <https://opendata.vancouver.ca/explore/dataset/street-lighting-poles/> | City of Vancouver | Open Government Licence – Vancouver 1.0 | 2026-11-10 |
| `bake/raw/stores.geojson` | <https://opendata.vancouver.ca/explore/dataset/storefronts-inventory/> | City of Vancouver | Open Government Licence – Vancouver 1.0 | 2026-11-10 |

| `bake/raw/lidar/494000_5457000.zip` (retired raw input; 1 GB) | <https://opendata.vancouver.ca/explore/dataset/lidar-2022/> | City of Vancouver | Open Government Licence – Vancouver 1.0 | 2026-11-14 |

| `bake/raw/heritage.geojson` | <https://opendata.vancouver.ca/explore/dataset/heritage-sites/> | City of Vancouver | Open Government Licence – Vancouver 1.0 | 2026-11-14 |
| `bake/raw/tax.json` (build years) | <https://opendata.vancouver.ca/explore/dataset/property-tax-report/> | City of Vancouver | Open Government Licence – Vancouver 1.0 | 2026-11-14 |
| `bake/raw/osm.json` (building floors, roofs, start dates, names; named places) | <https://www.openstreetmap.org/copyright> via the Overpass API | OpenStreetMap contributors | ODbL 1.0 | 2026-11-14 |

`bake/raw/stores.geojson` carried `business_name` (refetched 2026-11-14).

`eastvan/bake/lidar.py` baked the LiDAR tile to `eastvan/data/lidar.json`: roof heights per building on a half-metre grid, and the height and spread of each street tree.

Notes:
- Shop signs show the business names on record (Tom, 2026-11-14), as plain text, with no logos. The names belong to their businesses.
- The building outlines and heights date from 2009.
- The toy is not endorsed by the City of Vancouver.

## City data: the View

`eastvan/bake/view.mjs` bakes these inputs into `eastvan/data/view.bin`, the file the View loads. `eastvan/bake/map.mjs` bakes them into `eastvan/data/map.json` for the top-down map. The raw inputs stay local. Tom approved both on 2026-12-24.

| File | Source | Author | Licence | Fetched |
|---|---|---|---|---|
| `bake/raw/osm/*.json` (building outlines, heights, floors) | <https://www.openstreetmap.org/copyright> via the Overpass API | OpenStreetMap contributors | ODbL 1.0 | 2026-12-24 |
| `bake/raw/map/roads.json` (streets and alleys round the Drive) | <https://www.openstreetmap.org/copyright> via the Overpass API | OpenStreetMap contributors | ODbL 1.0 | 2026-12-24 |
| `bake/raw/east/*.json` (all East Van buildings, alleys and streets) | <https://www.openstreetmap.org/copyright> via the Overpass API | OpenStreetMap contributors | ODbL 1.0 | 2026-12-25 |
| `bake/raw/dem/w124.tif` (heights on a 30 m grid; 30.5 MB) | <https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N49_00_W124_00_DEM/Copernicus_DSM_COG_10_N49_00_W124_00_DEM.tif> | DLR, Airbus Defence and Space, ESA | Copernicus WorldDEM-30 licence, free with credit | 2026-12-24 |

The Blender scene (`eastvan/blender/`) also uses:

| File | Source | Author | Licence | Fetched |
|---|---|---|---|---|
| `bake/raw/port/port.json` (crane rails, piers, silos and yards at the port) | <https://www.openstreetmap.org/copyright> via the Overpass API | OpenStreetMap contributors | ODbL 1.0 | 2026-12-25 |
| `bake/raw/roofs/downtown.geojson` (5,226 measured roof pieces, downtown; 3.9 MB; approved by Tom) | <https://opendata.vancouver.ca/explore/dataset/building-footprints-2009/> | City of Vancouver | Open Government Licence – Vancouver 1.0 | 2026-12-25 |
| `bake/raw/roofs/strathcona-dtes.geojson` (2,396 measured roof pieces, Strathcona and the Downtown Eastside; 1.6 MB; approved by Tom) | <https://opendata.vancouver.ca/explore/dataset/building-footprints-2009/> | City of Vancouver | Open Government Licence – Vancouver 1.0 | 2026-12-25 |

`eastvan/blender/` turns the port, roof, map and height inputs into `eastvan/data/alley.bin.gz`, the file that the View (stop 6 of `eastvan/index.html`) loads. The annex below the scene links to all three sources under Attributions.

The height map is resampled and warped for the picture, so the licence asks for the line for adapted data: "produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved". It also asks for this one: "The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30." ([licence](https://docs.sentinel-hub.com/api/latest/static/files/data/dem/resources/license/License-COPDEM-30.pdf), article 6).

### Trees

| Files | Source | Author | Licence | Use |
|---|---|---|---|---|
| `shared/tex/leaf-sprigs.png`, and the 136 yard trees in `eastvan/data/alley.bin.gz` | [Realistic Trees Collection](https://sketchfab.com/3d-models/realistic-trees-collection-fe67c886eebf4bcb988d7c45e69995ad) | Jungle Jim | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Changed by `eastvan/blender/sprigs.py`: four sprigs baked to tone, rim and cover; four trees at three levels, each a light trunk and limbs with 48 to 260 leaf cards. Tom supplied the file, 2026-12-28; it stays out of the repo |

Looked at only, with nothing copied and no picture kept:

| Source | For |
|---|---|
| [Vancouver Lookout, Harbour Centre](https://commons.wikimedia.org/wiki/File:Vancouver_Lookout,_Harbour_Centre.jpg) and [Harbour Centre, 2022](https://commons.wikimedia.org/wiki/File:Vancouver_(BC,_Canada),_Harbour_Centre_--_2022_--_1860.jpg), Wikimedia Commons | The model of Harbour Centre |
| [Vancouver Downtown Skyline](https://commons.wikimedia.org/wiki/File:Vancouver_Downtown_Skyline_(53442520791).jpg), Wikimedia Commons | The bands on the tower walls |
| [Scotia Tower Vancouver 2015](https://commons.wikimedia.org/wiki/File:Scotia_Tower_Vancouver_2015.jpg), Wikimedia Commons | The model of Scotia Tower |
| Google Street View, five lanes, 2026-12-26 | Notes on what stands in a lane: `docs/research/east-van-alleys/what-stands-in-a-lane.md` |

The cars, the pickup and the trolleybus are this project's own shared models. The View is not endorsed by the City of Vancouver, the Copernicus programme or any other source.

## Textures: the realistic postcard

`eastvan/postcard/real/` uses five texture sets from [Poly Haven](https://polyhaven.com/), all CC0 1.0. Each set is three 1k JPG files in `eastvan/postcard/real/assets/`: colour (`_diff`), normal (`_nor_gl`) and AO, roughness, metal (`_arm`). Tom approved the list on 2026-11-14.

| Files | Source | Author | Licence | Size | Fetched |
|---|---|---|---|---|---|
| `asphalt_02_*_1k.jpg` | <https://polyhaven.com/a/asphalt_02> | Rob Tuytel | CC0 1.0 | 2.3 MB | 2026-11-14 |
| `white_planks_clean_*_1k.jpg` | <https://polyhaven.com/a/white_planks_clean> | Rob Tuytel | CC0 1.0 | 1.4 MB | 2026-11-14 |
| `concrete_floor_02_*_1k.jpg` | <https://polyhaven.com/a/concrete_floor_02> | Rob Tuytel | CC0 1.0 | 1.1 MB | 2026-11-14 |
| `bark_brown_02_*_1k.jpg` | <https://polyhaven.com/a/bark_brown_02> | Rob Tuytel | CC0 1.0 | 1.9 MB | 2026-11-14 |
| `leafy_grass_*_1k.jpg` | <https://polyhaven.com/a/leafy_grass> | Charlotte Baglioni | CC0 1.0 | 3.7 MB | 2026-11-14 |

