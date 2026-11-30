---
# stimming-obhy
title: 'Border Run: the real line through the land, E19 to Antwerp'
status: draft
type: epic
priority: low
created_at: 2026-11-30T19:03:46Z
updated_at: 2026-11-30T19:03:46Z
---

Tom, 2026-11-30: "the trainline crosses over the E19 in holland somewhere until it's on the side where it cruises thru into and through belgium -- also the infrastructure beside the E19 towards antwerp is in a recess -- kind of a tunnel with openings -- also -- the train tracks are elevated by luchtbal -- and there's the river scheldt- the ring- sportpaleis etc etc -- the track is just completely straight -- think we can have it follow the actual curve of what the real train line does? this will be an epic bean -- not for immediate or direct implementation now"

Not for now. Each ask below becomes its own feature when Tom picks it.

## Today (the engine, shared with Train Ride)

- The world is baked in a route frame: x is the route metre, z the metres out from the line. Every map follows that frame, so the track runs straight and the land unrolls beside it.
- line.json holds the real curvature (1 / 10 km, every 20 m). It drives only the carriage's roll, the head's sway and the view's swing.
- Car paths and OSM detail cover the window side; the far side's roads are not drawn.
- The eye rides 6 m above the lowest ground near the line, so a viaduct does not lift it.
- A tunnel is drawn whole; an open cutting between bores reads as open land.

## Asks

1. The real curve: the track bends through the land as the real line does (the world turns with the route heading, or a true-coordinate world). The biggest change; opt-in per line, Train Ride unchanged unless Tom asks.
2. The E19 crossing in the Netherlands: the high-speed line passes over the A16 and E19, then runs beside the motorway on its own side into Belgium. Show the crossing and the motorway on the right side all the way.
3. HSL 4 beside the E19 towards Antwerp: a cutting, partly covered, a tunnel with openings. Today the covered bits (142.15 to 142.46 km and 142.90 to 143.14 km) draw as full tunnels and the trench between as open land.
4. The viaduct at Antwerpen-Luchtbal: the track rides high; the view looks down on the city (line.json marks bridges near 145 km).
5. Antwerp in view: the Scheldt, the R1 ring, the Sportpaleis and more landmarks (with the earlier Wikidata landmarks idea).

## Related

stimming-348v (Brussel-Centraal underground: tunnels and trenches), stimming-mu0b (the west window: the far side's roads), stimming-tc8r (Brussels as a city).

- [ ] Spike: route frame against true geometry for ask 1; cost, frame time, what Train Ride keeps
- [ ] One feature bean per ask, when Tom picks it
- [ ] Tom picks the order
