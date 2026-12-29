---
# stimming-r3or
title: 'Border Run: real map tiles along the bend (spike: Antwerp)'
status: todo
type: feature
priority: normal
tags:
    - toy:benelux
created_at: 2026-11-30T21:53:05Z
updated_at: 2026-12-14T20:06:32Z
parent: stimming-obhy
---


Tom, 2026-11-30: "B: real map tiles -- set up bean dont implement -- leave toy as is right now". Not for now: the toy stays as it is.

The world leaves the straight route frame. The land bakes as square tiles in real map positions along the corridor and stands where it really is; the camera rides the real line and its heading, so the sun, the light and the scenery turn with each bend.

## Scope of the spike

Antwerp, 140 to 150 km (the 88 degree turn into Luchtbal, Centraal, Berchem), behind a dev toggle. Train Ride and the rest of Border Run keep the straight line.

- [ ] Tile format: square tiles in EPSG:25831 along the corridor (size, levels, what each holds: heights, water, roads, fields, woods, aerial); budget against the size limit
- [ ] Bake: the tile set for 140 to 150 km from the raw data already downloaded (both sides of the line)
- [ ] Engine: a terrain layer that draws real tiles round the camera; the camera on the real centreline with its heading; sun and sky stay fixed in the world
- [ ] Engine: placed things in real coordinates (houses, trees, walls, trench walls, gantries, lamps, bridges, piers, stations, roads and cars)
- [ ] Dev toggle to ride the spike stretch; the top view in real coordinates
- [ ] Cost: frame time and size against today's strip maps
- [ ] Tom judges the spike; then decide the whole line

## Why B, not A

A (bending the strip maps) overlaps itself on the inside of tight curves past the radius (574 m at its tightest, Luchtbal to Centraal). B has no overlap, serves both windows from one tile set (stimming-mu0b), and puts the E19, the ring and the Scheldt where they are.
