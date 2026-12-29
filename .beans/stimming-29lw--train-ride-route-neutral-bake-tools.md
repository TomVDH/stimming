---
# stimming-29lw
title: 'Train Ride: route-neutral bake tools'
status: todo
type: task
priority: normal
tags:
    - toy:trainride
created_at: 2026-11-30T02:23:38Z
updated_at: 2026-12-14T20:10:54Z
parent: stimming-izlx
---


Phase 2 of the second ride (stimming-qvct): the bake tools in `trainride/tools/` take a route config, so one pipeline bakes Zürich and Schiphol to Brussel Zuid.

## What is wired to Switzerland today (read 2026-11-29)

| Tool | Swiss facts |
|---|---|
| every tool | Local metres round 47.25 N, 9.0 E (`en`, `ll`, `cl`); the window on the "lake side" |
| `fetch.sh` | Terrarium tile range, Overpass bbox, the named lakes |
| `track.py` | The station sequence `seq`; OSM name patches (Au ZH, Weesen) |
| `build.py` | Tile range `X0..Y1`; `LEVEL` (lake levels); rail floors per stretch (410, 413, 425 m); map 4096 x 256 to 18.4 km; skips Unterterzen |
| `near.py`, `fields.py`, `woods.py`, `sat.py` | LV95 (EPSG:2056) and the Swiss sources: swissALTI3D, BLW parcels, BAFU NFI, SWISSIMAGE |
| `shore.py` | The lake names |
| `buildings.py` | "Zurich keeps most of its blocks" |

The raw downloads (`dem/`) are not in the repo. A byte-equal Zürich re-bake needs a full re-download; the proof is config identity: with the Zürich config every constant equals today's literal.

## Plan

- One `route.json`-like config per route: centre, bbox, station sequence, name patches, window side, map size and reach, water levels, rail floors, sources.
- Geometry steps shared: track, grid, corridor, line, tunnels, roads, car paths, buildings, shore.
- Source steps per country: heights, aerial, fields, woods. The output formats stay as they are; they are the engine's input.

## Checklist

- [ ] Route config file and a loader shared by the tools
- [ ] Geometry tools read the config
- [ ] Source tools split by country; Swiss ones unchanged in output
- [ ] Config identity check for Zürich

## Done instead, 2026-11-29

The Swiss tools stay as the record of Train Ride's bake: their raw downloads are gone, so a Zürich re-bake would need a full re-download.
New config-driven tools in trainride/bake/ (README there) bake the Schiphol to Mechelen line from benelux/bake/config.json: rail, track, grid, heights, osm, fields, woods, sat, route, near, tunnels, shore, roads, carpaths, buildings, line.
Engine fields they write: route.json aer (aerial columns) and bs (building step); ride.json sound and stops.
