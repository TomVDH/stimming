---
# stimming-obhy
title: 'Border Run: the real line through the land, E19 to Antwerp'
status: draft
type: epic
priority: low
tags:
    - toy:benelux
created_at: 2026-11-30T19:03:46Z
updated_at: 2026-12-14T20:12:29Z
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

## Data for a raised or sunken track (checked 2026-11-30)

- OSM, in raw/rail.json already: bridge=yes 1883 ways, bridge=viaduct 66, embankment=yes 402, cutting=yes 91, covered=yes 69, tunnel=yes 366, layer -2 to 2. line.py keeps the bridges on the line (126 in line.json). A flag and a span, no height.
- Height: AHN and DHMV each have a surface model and a terrain model. On a viaduct the surface model holds the deck and the terrain model the ground, so surface less terrain along the track gives the track's real height above the ground, every few metres. UrbIS has a surface model for Brussels (CC0).
- Gap: the surface squares came for the building band only; along the track at Antwerpen-Luchtbal (143.8 to 145.4 km) they are missing. Fetch them along the track.
- Official registers, not checked yet: BGT via PDOK (bridge parts), Flemish GRB (kunstwerken), Infrabel and ProRail open data.

## Test: Antwerpen-Luchtbal to Antwerpen-Centraal (Tom, 2026-11-30: "let's fetch to get the stretch from antwerpen luchtbal to antwerpen centraal tested")

DHMV 1 m surface and terrain models, 500 m squares along the track, 144.3 to 147.9 km (9 squares each, in raw/dem/dhmv-dsm-1m and dhmv-dtm-1m). Every 50 m: deck is the surface less the terrain on the track; raise is the terrain on the track less the terrain 30 m to each side.

| km | What the data shows | OSM |
|---|---|---|
| 144.30 to 144.35 | embankment, +4 to +5 m | none |
| 144.40 to 144.50 | bridge at Luchtbal, deck +6 to +7.5 m | bridge=yes |
| 144.55 to 144.65 | embankment, +3.5 to +4.7 m | none |
| 144.70 to 145.00 | near ground level | bridge, embankment in spots |
| 145.10 to 145.15 | bridge, deck +9 m | bridge=yes |
| 145.30 to 145.40 | high embankment, +8 m | embankment=yes |
| 145.45 to 145.55 | bridge, deck +7 m | bridge=yes |
| 145.60 to 145.80 | ramp down, to -2 m | none |
| 145.85 to 147.75 | Noord-Zuid tunnel; the surface model shows the city above, not the track | tunnel=yes, layer -3 to -1 |

Result: the two models give the raise of a bridge and an embankment to the metre, and the ramp into the tunnel. OSM flags the bridges and some embankments, not all, and gives no height. In a tunnel only OSM's layer helps. The engine today puts the eye 6 m over the lowest ground near the line, so this whole stretch rides at street level, not 4 to 9 m up.
Probe script: scratchpad trackheight.py (not in the repo); a bake step would sample the same way along the whole line.

## Decision: tile along the real bend (Tom, 2026-11-30)

Tom: "we will then just tile along the accurate bend" (after: "what if we bend the train track"). The world is no longer laid along a straight line: its tiles follow the real line's curve, and the camera rides the real heading, so the sun, the light and the scenery turn with it.

Two ways to build it, for the spike to settle:
- A. Keep the route-strip maps; lay each tile's vertices along the real centreline (route metre and offset to real position). Less rebake. On the inside of a tight curve the strip overlaps itself past the radius (574 m at its tightest, Luchtbal to Centraal), so the inside reach is cut there.
- B. Bake the land as real geographic tiles along the corridor and place them where they are. A larger rebake and a new terrain layer, but no overlap, both windows from one set of tiles, and the real E19 and the Scheldt in place.
Either way every placed thing (houses, trees, walls, gantries, lamps, bridges, piers, trench walls, stations) moves from route coordinates to real ones, and Train Ride keeps its straight line unless Tom asks.

- [ ] Spike: one Antwerp stretch (140 to 150 km) tiled along the real bend behind a dev toggle; A or B

Tom chose B, real map tiles (2026-11-30): bean stimming-r3or, todo, not for now.
