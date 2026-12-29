---
# stimming-yqdr
title: 'Brussels: buses on their own lanes, at their stops'
status: completed
type: task
priority: normal
tags:
    - toy:transit
created_at: 2026-12-27T21:28:55Z
updated_at: 2026-12-27T21:48:43Z
parent: stimming-xo4w
---

Stage 3c of stimming-xo4w. Tom, 2026-12-27, on the trams: "Good, now the buses".

- [x] The ways and the stops of the buses from the map
- [x] Buses in Brussels colours, and the other two companies' colours where a model has them
- [x] Buses, trams and cars give way to each other
- [x] The last plain boxes go
- [x] Tests, docs, a look by eye
- [x] Tom looks: "Good, now the people", 2026-12-27

## Notes

- Gaps between single drivers did not work with buses: two could wait for each other for ever. junctions.ts replaces that rule for all in the streets. Each holds its whole way through a junction, as the trains do on the switches.
- The columns of the covered street stood in a lane of the buses. They stand on the strip between the two lanes now.
- Left out: the Walloon buses, since no model has their colours; riders; stop poles.
- transit/src/scene/buses.ts holds the look of the European buses for any place. Mechelen has its own copy of that code in scene/buses.ts and could use this one.

## Summary of Changes

Buses run on the bus ways of the map, and all in the streets share the junctions.
