---
# stimming-9vck
title: 'Brussels: people who walk, wait, board and cross'
status: completed
type: task
priority: normal
tags:
    - toy:transit
created_at: 2026-12-27T21:48:43Z
updated_at: 2026-12-27T22:48:52Z
parent: stimming-xo4w
---

Stage 4 of stimming-xo4w. Tom, 2026-12-27, on the buses: "Good, now the people".

- [x] Floors, stairs and ways for people, from the map
- [x] People walk between the trains, the metro, the trams, the buses and the streets
- [x] Crossings where the map has them; those who drive let people go
- [x] People board and leave, and some ride
- [x] Tests, docs, a look by eye
- [x] Tom looks: "Good, now the materials", 2026-12-27

## Notes

- The map has a flight of stairs from the hall up to each platform from tracks 5 and 6 on, all at the left face of the block. That is how people reach the trains.
- The stairs from the square went through the soil. They have a shaft now, as long as the real one.
- transit/src/crossings.ts and transit/src/scene/riders.ts hold for any place. Mechelen has its own copies in zebras.ts, scene/trains.ts and scene/buses.ts, and could use these.
- Left out: suitcases for the shared people (a change in shared/), escalators, lifts, cyclists.

## Summary of Changes

640 people walk, wait, board, ride and cross, over nine stairs and 16 crossings.
