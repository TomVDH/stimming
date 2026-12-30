---
# stimming-1lga
title: 'Commercial–Broadway: the real buildings round the corner'
status: completed
type: feature
priority: normal
tags:
    - toy:transit
created_at: 2026-12-27T07:39:23Z
updated_at: 2026-12-28T00:28:12Z
parent: stimming-1j4f
---

Tom, 2026-12-27: "pay attention to the buildings around the intersection etc. . faregates-- the safeway -- rio theatre etc".

Seen in Street View (July 2024) and in photographs on Wikimedia Commons (2020 to 2025). Looked at only; nothing is copied. No shop, theatre or operator names, numbers or logos on the models. One building at a time, and Tom looks after each.

- [x] The theatre: a red upright sign with bulbs, a white and red arch on dark tiles, a round marquee, striped awnings (building 4 in `map.ts`, and the first 3 m of 1)
- [x] The fare gates: rows of grey cabinets with blue fronts and dark paddles in both station houses, and the people walk through them
- [x] The drugstore under the guideway, and the station's real doors. Tom, 2026-12-27: "you invented an entrance where the shoppers drug mart is"
- [x] The station's south lobby beside the market, with two rows of gates and a flight of stairs to each platform
- [x] The market's car park, with cars. Tom, 2026-12-27: "Good, car park next"
- [x] Parked cars with their lamps off (`stimming-ynt7`)
- [x] The station's door on 10th Avenue, with gates, ticket machines, a flight up to the old platform, and shut rooms for bicycles. Tom, 2026-12-27: "10th Avenue door"
- [x] The big market beside the upper station: a pale olive top, terracotta panels with trellises, pale piers with round lamps, a gabled door to the car park (11)
- [x] South-west corner: a bank with a tall green-blue glass wall on Broadway, a blue band, a thin dark red canopy, a jagged roof line on the Drive (0, 2, 12, 17). Tom, 2026-12-27: "The glass bank"
- [x] North-west corner: a low dark bank with a red band (3), and west of it a health centre of four storeys, brick with big windows (15). Tom, 2026-12-27: "Dark bank and clinic"
- [x] North-east corner: brick with big windows and white bays, a glass canopy (5). Tom, 2026-12-27: "Brick house, white bays"
- [x] South-east corner: a closed low bank, grey concrete with a deep dark roof edge, a blue fence, and a small open shop at its south end (16). Tom, 2026-12-27: "Closed grey bank"
- [x] The upper station north of Broadway: a silver wing on five white masts with struts, and an arch over the old hall with walls of glass and fins. Tom, 2026-12-27: "Station roofs"
- [x] The upper station over and south of Broadway: white trusses on the bridge, a lattice on the new platform's hall, and nine hoops of tubes over the old platform. Tom, 2026-12-27: "Lattice frames"

## Notes

The theatre stands in `transit/src/broadway/theatre.ts` and `scene/theatre.ts`. Tom, 2026-12-27: "Good, fare gates".

The gates stand in `transit/src/broadway/gates.ts` and `scene/gates.ts`. Each way through a row gets a lane of its own direction by chance. The crowd costs no more than before (about 1.5 ms a step for 1170 people in Node). A hole in the walls of the big station house is shut too: some people walked over the trench. The first version put rows in both houses at Broadway, where the drugstore stands: wrong. Now two rows stand behind the two real doors north of Broadway. Tom, 2026-12-27: "Right, do the Safeway". The market is `scene/market.ts`, and the lobby `south.ts` and `scene/lobby.ts`.

The centre on the south-west corner stands in `transit/src/broadway/centre.ts` and `scene/centre.ts`. It fills four of the city's outlines: the bank, the stair tower and the concrete part south of it are one building.

The two houses on the north-west corner stand in transit/src/broadway/northwest.ts, scene/bank.ts and scene/clinic.ts. bake/map.py writes the health centre's outline. The parts that two fronts share moved to scene/fronts.ts. People could not pass a lamp post on the Drive beside the bank, and went through the lane behind it: now they squeeze past it, as they do past a trunk.

The brick house on the north-east corner stands in transit/src/broadway/northeast.ts and scene/brick.ts. It is 2 m higher than the city's outline says, so the station's arched roof cut into it: that roof is narrower now (scene/station.ts).

The closed bank on the south-east corner stands in transit/src/broadway/southeast.ts and scene/closed.ts. Its windows never light up. People walk round its fence (routes.ts). The advertising board on its roof is left out. All four corners of the crossing are done.

The two roofs north of Broadway stand in transit/src/broadway/roofs.ts and scene/roofs.ts. The map's outline `arch` is the wing over the forecourt. It stood wrongly as a round roof over both tracks before. The old hall's arch comes down over its stairs, so `lowEnd` keeps people out of the last 8 m of that floor.

The white frames stand in transit/src/broadway/frames.ts and scene/frames.ts. The old platform's glass vault with its round hoops was a guess: the real roof is metal with round edges, behind a wall of glass past the west track.

The door on 10th Avenue stands in transit/src/broadway/south.ts and scene/tenth.ts. The pier under the old platform's south end moved to the front there, because the new flight stands in its place.

## Summary of Changes

All buildings round the crossing and both halves of the station follow Street View: the theatre, the drugstore, the market with its car park, the four corners, the roofs, the frames, the lobby and the door on 10th Avenue. No names, numbers or logos. Each stands in a pure file of its own in transit/src/broadway/ with its shapes in scene/.
