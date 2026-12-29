---
# stimming-gdva
title: 'Vancouver: a real freight train in the trench'
status: completed
type: task
priority: normal
tags:
    - toy:transit
created_at: 2026-12-26T21:48:05Z
updated_at: 2026-12-26T21:52:19Z
parent: stimming-w4ls
---

Stage 6 of stimming-w4ls, first step. Tom, 2026-12-26: "Good, build the freight". Tom, 2026-12-25: "No, it just comes".

- [x] Shared vehicles: a diesel locomotive, a well car, a container, a hopper and a tank car (`shared/vehicles/freight.ts`), on the Vehicles card
- [x] A timetable: long slow trains, both ways, 2 to 4 minutes apart (`transit/src/broadway/freight.ts`)
- [x] The train in the trench in place of the plain boxes, with shadows
- [x] Tests, docs, and the pictures of the Classic place the same as before
- [x] Tom's look: "Good, add the rain", 2026-12-26

## Summary of Changes

A freight train of two diesel locomotives and 24 to 38 wagons runs through the trench by itself, in both directions, in place of the plain boxes. The models stand in `shared/vehicles/freight.ts`, the timetable in `transit/src/broadway/freight.ts`.
