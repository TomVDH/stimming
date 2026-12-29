---
# stimming-5jv8
title: 'Window seat: real streets and lights below, from OpenStreetMap'
status: completed
type: task
priority: normal
tags:
    - toy:window
created_at: 2026-12-23T08:55:03Z
updated_at: 2026-12-23T10:27:32Z
parent: stimming-ontp
---

Tom, 2026-12-23: "can we soehow OSM the lower mainland for the street and lighting pattern below"

## Today

- `townVan()` in `window/src/shader.ts` draws one made-up grid over all built-up land: a main road every 805 m, avenues every 100 m, streets every 160 m, all north to south and east to west.
- The coast, the height, the built-up land and the forest are real already (`tools/vancouver/bake.py`).

## Proposed

1. [x] Bake the main roads from OpenStreetMap (motorways to tertiary roads) into a picture of the distance to the nearest road, with its class. The shader reads it in place of the 805 m grid. Highway 1, the bridges and Kingsway then show as real lines of light.
2. [x] Bake a coarse map of the local streets: how dense they are, and which way they run. The street grid in the shader then turns and stretches with each district.
3. [x] Lamp light from the road class, the local street density and the land use: downtown, port and industry bright, suburbs soft.

One visual change at a time, with Tom's look after each.

## Limits

- Bake offline, as `bake.py` does. The toy never calls a map server.
- The toy is about 3.3 MB of files now. Keep the new maps under 1.5 MB (5 MB is the comfortable maximum).
- OpenStreetMap needs a credit line (ODbL): `CREDITS.md` and the credits page.
- Measure the size of the road data first. One count query to the public server failed on 2026-12-23.

## Open

- [x] Tom says yes to the order (he started each step in turn)

## Step 1, 2026-12-23

- Size: 40,130 ways, 257,481 points, 30 MB of downloads in 24 small Overpass queries. The baked file `window/van-roads.png` is 648 KB.
- Each 106 m texel holds its nearest road as a line, so the roads stay thin and sharp on a coarse grid. Details: `docs/toys/window.md`.
- Bridges show over the water. Bigger roads burn brighter. The small street grid is as it was.
- Checked in the pane at Night, Dusk and Golden hour, aft left; at Night also aft right and with `?van=0`.
- Not measured: the frame rate. The pane was hidden.
- [x] Tom looks at the roads (2026-12-23: "Yes, start step 2")

## Step 2, 2026-12-23

- Size: 51,514 small streets, 449,789 points, 39 MB of downloads in 24 Overpass queries. The baked file `window/van-streets.png` is 160 KB; both road files together are 808 KB.
- Each district of about 425 m holds the grid that fits its real streets: heading, two spacings, places, and how well it fits. Winding districts get irregular blocks of the same size. Details: `docs/toys/window.md`.
- Checked in the pane at Night, Dusk and Golden hour, aft left; at Night also aft right and with `?van=0`.
- Not measured: the frame rate. The pane was hidden.
- [x] Tom looks at the small streets (2026-12-23: "Yes, start step 3")

## Step 3, 2026-12-23

- Size: 6,221 land-use areas and 1,498 buildings of seven floors or more. The baked file `window/van-lights.png` is 40 KB; the three files together are 848 KB.
- The light comes from the street density, the land use and the tall buildings. Downtown, Metrotown and Broadway burn bright and white, suburbs soft and orange, docks by masts. Details: `docs/toys/window.md`.
- The big roads burn brighter since step 1; their lamps now follow the district a little.
- Checked in the pane at Night, Dusk and Golden hour, aft left; at Night also aft right and with `?van=0`.
- Not measured: the frame rate. The pane was hidden.
- [x] Tom looks at the light (2026-12-23: "Yes, close the bean")

## Summary of Changes

- Real main roads and bridges (`0163f8fab`), small streets by district (`71d93ed6b`) and lamp light by district (`1fc4565a6`), all baked offline from OpenStreetMap.
- Three map files, 848 KB together. The bake scripts are in `tools/vancouver/`; the details are in `docs/toys/window.md`.
- Not measured: the frame rate.
