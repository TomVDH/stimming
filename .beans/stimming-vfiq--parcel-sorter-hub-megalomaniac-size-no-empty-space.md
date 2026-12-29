---
# stimming-vfiq
title: 'Parcel sorter hub: megalomaniac size, no empty space, PBR and volumetrics'
status: completed
type: task
priority: normal
tags:
    - toy:sorter
created_at: 2026-12-23T11:26:15Z
updated_at: 2026-12-24T05:23:56Z
parent: stimming-e74b
---

Tom, 2026-12-23: 'make this a megalomaniac proportions like insane -- also pbr EVERYTHIG -- lets bring in volumetrics where needed -- what zany things could happen here' and 'there cannot be any spae unoccupied by sorters splitters conveyors packagers , smelters etc'.

One visual change, one commit, one look each:

- [x] Megalomaniac size: the hall far bigger in length, width and height
- [x] No empty space: machines fill the floor and the air (splitters, packers, balers, smelters, more conveyors), each in the flow
- [x] Machines out again (Tom, 2026-12-23: 'yikes tis iw way too much -- ring back empty space wtf'). They stay in git at b98133cee.
- [x] PBR on everything with shared/surfaces-gl.ts, Dev rows
- [x] Volumetrics where needed: sun and moon shafts, lamp cones (`sorter/src/hub/air.ts`). No steam or heat: the smelters are gone.
- [x] Zany events: list for Tom, build his picks

- [x] Slow falling box (Tom's pick, 2026-12-23: 'Slow falling box'): a giant box tips off a bridge, falls slowly, lands in a dust cloud

- [x] Box with legs (Tom's pick, 2026-12-23: 'Box with legs'): a box gets legs, climbs off the belt and walks to another chute

- [x] Cat on a carrier (Tom's pick, 2026-12-23: 'Cat on a carrier'): a cat sleeps on a carrier and rides the loop all day

Cat: Tom, 2026-12-23: 'make the cat black'. The first cat was a ginger tabby.

- [x] Sneezing box (Tom's pick, 2026-12-23: 'Sneezing box'): a box sneezes and its whole row hops

- [x] House-size box (Tom's pick, 2026-12-23: 'Build the big box'): a box the size of a house comes down in front of the core, and every belt stops to let it pass

## Summary of Changes

- The hall is about 1.3 km long and 190 m high, with decks, giant belts, bridges and three cores. Every material has the shared PBR surfaces. Sun shafts and lamp cones light the dust.
- Tom took the extra machines out again, so the hall stays open.
- Five zany things, all Tom's picks: a slow falling box, a box with legs, a black cat on a carrier, a sneezing box, and a house-size box that stops every belt.
- Each event has its own view, Dev group and tests. They take turns in the cuts. None has sound.
