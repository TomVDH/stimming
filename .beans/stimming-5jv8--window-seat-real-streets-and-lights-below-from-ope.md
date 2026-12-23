---
# stimming-5jv8
title: 'Window seat: real streets and lights below, from OpenStreetMap'
status: draft
type: task
created_at: 2026-12-23T08:55:03Z
updated_at: 2026-12-23T08:55:03Z
parent: stimming-ontp
---

Tom, 2026-12-23: "can we soehow OSM the lower mainland for the street and lighting pattern below"

## Today

- `townVan()` in `window/src/shader.ts` draws one made-up grid over all built-up land: a main road every 805 m, avenues every 100 m, streets every 160 m, all north to south and east to west.
- The coast, the height, the built-up land and the forest are real already (`tools/vancouver/bake.py`).

## Proposed

1. [ ] Bake the main roads from OpenStreetMap (motorways to tertiary roads) into a picture of the distance to the nearest road, with its class. The shader reads it in place of the 805 m grid. Highway 1, the bridges and Kingsway then show as real lines of light.
2. [ ] Bake a coarse map of the local streets: how dense they are, and which way they run. The street grid in the shader then turns and stretches with each district.
3. [ ] Lamp light from the road class, the local street density and the land use: downtown, port and industry bright, suburbs soft.

One visual change at a time, with Tom's look after each.

## Limits

- Bake offline, as `bake.py` does. The toy never calls a map server.
- The toy is about 3.3 MB of files now. Keep the new maps under 1.5 MB (5 MB is the comfortable maximum).
- OpenStreetMap needs a credit line (ODbL): `CREDITS.md` and the credits page.
- Measure the size of the road data first. One count query to the public server failed on 2026-12-23.

## Open

- [ ] Tom says yes to the order
