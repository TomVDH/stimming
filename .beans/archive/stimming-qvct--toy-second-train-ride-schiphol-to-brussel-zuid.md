---
# stimming-qvct
title: 'Toy: second train ride, Schiphol to Brussel Zuid'
status: completed
type: feature
priority: normal
created_at: 2026-11-30T02:19:08Z
updated_at: 2026-11-30T08:21:19Z
---

Tom, 2026-11-29: a second train ride, Schiphol to Brussel Zuid, on the high-speed line (Schiphol, Rotterdam, HSL-Zuid, HSL 4, Antwerpen-Centraal, Mechelen, Brussel Zuid; about 210 km). Its own toy in the Lab, on the Train Ride engine (stimming-izlx). The whole line, coarser maps, under 10 MB.

Stack type: Scene. Working id `benelux`; Tom picks the name (no brand names).

Tom, 2026-11-29: "We should get the same package of land data we got for swiss -- let's try open sources or sources open to the public."

## The land data package

Survey of 2026-11-29: each endpoint answered a capabilities or sample request. "Unverified" items need a check at download time.

| Layer | Swiss bake | NL | Flanders | Brussels |
|---|---|---|---|---|
| Rail, stations, roads, buildings, water, names | OSM (Overpass) | OSM | OSM | OSM |
| Heights | swissALTI3D + Terrarium z13 | AHN4 DTM 0.5 m, PDOK WCS `service.pdok.nl/rws/ahn/wcs/v1_0` (`dtm_05m`), CC0 | DHMV II DTM 1 m, WCS `geo.api.vlaanderen.be/DHMV/wcs` (`DHMVII_DTM_1m`), Modellicentie gratis hergebruik | DHMV II covers Brussels; UrbIS DTM 2019 (CC0) as a check |
| Aerial photo | SWISSIMAGE | PDOK Luchtfoto `Actueel_ortho25` or one fixed year, WMTS `service.pdok.nl/hwh/luchtfotorgb/wmts/v1_0`, CC BY 4.0 | Summer mosaic `OMZRGB24VL`, `geo.api.vlaanderen.be/OMZ/wms` (the "meest recent" mosaic is winter, leaf-off) | UrbIS `Ortho2024Eo` (Sept 2024, CC0) if OMZ does not cover Brussels |
| Fields | BLW parcels | BRP Gewaspercelen, OGC API `api.pdok.nl/rvo/gewaspercelen/ogc/v1`, CC0 | Landbouwgebruikspercelen, OGC API `geo.api.vlaanderen.be/Landbgebrperc/ogc/features/v1`, Modellicentie | none (little farmland) |
| Woods | BAFU NFI | TOP10NL `terrein_vlak` forest classes (Kadaster, CC BY 4.0, unverified) or ESA WorldCover | Groenkaart 2024 / Boswijzer 2024, WCS `geo.api.vlaanderen.be/ANB/wcs` | ESA WorldCover 2021 tree class (CC BY 4.0) |
| Buildings with heights (extra) | none | 3DBAG (CC BY 4.0, unverified) | footprints only (GRB) | footprints only (UrbIS) |

Traps:
- TAW (Belgium) sits about 2.3 m below NAP (unverified): correct the heights at the border, or the join steps.
- AHN has NoData holes at water and buildings: fill them.
- Leaf-on on both sides: PDOK summer flight and the Flemish summer series, never the Flemish winter mosaic.
- EOX Sentinel-2 cloudless after 2016 is CC BY-NC-SA: do not use it on the public site.
- The per-year Flemish parcel host `geoservices.landbouwvlaanderen.be` did not answer; the `geo.api.vlaanderen.be` collection did.

Credits this set needs: OpenStreetMap contributors; AHN; Beeldmateriaal Nederland; RVO BRP; "Bron: Digitaal Vlaanderen"; "Bron: Agentschap Landbouw en Zeevisserij"; "Bron: ANB" if used; UrbIS if used; ESA WorldCover if used; Kadaster if TOP10NL is used.

## Checklist

- [x] Route-neutral bake tools: trainride/bake/ (stimming-29lw)
- [x] Tom's yes on the source list before any download (2026-11-29: open data, both sides)
- [x] Fetch the corridor: OSM, heights, aerial, fields, woods; licence checked at download (about 1.5 GB raw, out of git)
- [x] Bake the line to Mechelen (first stage); 8.9 MB shipped
- [x] Route pack: benelux/ride.json (stops at Rotterdam and Antwerp; the plain stretch throughout)
- [x] Page and src/main.ts on the engine; toys.json Lab entry; CREDITS.md rows
- [x] docs/toys/benelux.md
- [x] Tom rides it live

## Window sides (Tom, 2026-11-29)

Tom: "We'll do both sides of train for this one -- but we'll start with one."
The Swiss engine bakes one side only (rows from -400 m to the window side's reach). Both sides need a second map set or a two-sided map; the first side ships first.

## First stage (Tom, 2026-11-29)

Tom: "We're going from Schiphol to Mechelen for the first stage." The trace: 171.0 km, 60% on HSL-Zuid and HSL 4.
The engine shows the window left of travel; southbound that looks east. The first bake takes the left window; the west window needs the ride run north or engine work (open).

## Next (Tom, 2026-11-29)

- True building heights: done (surface model less ground, 332k buildings).
- E19 detail: carriageways at lane width (done); noise walls (97 fetched), gantries and stations to draw.
- Stations and landmarks: Antwerpen-Centraal and station footprints; Wikidata heights.
- Look: far water reads green (lake colour keyed to Zürich stretch kinds).
- Name and Lab entry: Tom named it Border Run (Grensrit), 2026-11-29. toys.json Lab entry in Vistas; Tom: "Yes, add the card"; the Lab card is in (stimming-mfiw).

## E19 walls and gantries, 2026-11-29 (Tom: walls and gantries first)

- Noise walls: 88 OSM walls, 37 km in 4 m sections (walls.json); concrete courses, steel posts, coping, a gravel foot. Props keep off them through the road map.
- Gantries: 39 from OSM, plus 35 on the E19, 1 km and 500 m before each exit, across the exit's carriageway at its lane width.
- Engine: props/walls.ts and props/gantries.ts load only when ride.json asks; Zürich: 0 pixels differ in 6 frames over three views.

Tom, 2026-11-29, on the walls and gantries: "Keep them".

## Antwerpen-Centraal shed, 2026-11-29 (Tom: the hall next)

- A new station kind, the shed: ride.json sheds names the stations. The town platform without its canopy, under a glazed barrel vault after Antwerpen-Centraal's (185 x 66 x 44 m): green iron ribs each 9.25 m, sooty glass, glazed gables, a stone arcade on the east side, two more platforms and a waiting train.
- The hall flag keeps rain and direct sun out under it.
- Through trains really stop at level -2; the ride takes the 1905 shed, for the view.
- Zürich: 0 pixels differ in 6 frames over three views.

Tom, 2026-11-29: "can't quite discern it - or see it." From the window only the vault's foot showed, upright, like a glass wall; the waiting train hid the rest. Second take: the vault springs from a 9.5 m stone arcade, the eye lifts 0.15 rad under a shed, no waiting train, brighter glass, deeper ribs.

Tom, 2026-11-29: "Change the look": truer to the real shed, then a busier platform (one at a time). Truer take: the arch springs from platform level (Van Bogaert's section), open lattice trusses, oxblood red ironwork as restored 1993-2009, clear glass; the stone arcade goes.

Tom, 2026-11-29: "Keep, do the platform", then "lets use silhouettes from frietkot etc". Busy platform under the shed: Frietkot's figures (frietkot/figures.js, loaded only for a line with a shed) in its ink style, rimmed by the hall's light; builds and waiting poses vary; suitcases, benches every 24 m, four lit departure boards, a train on the far track. Half the groups stand within 25 m of the stop, in the window's view.

Tom, 2026-11-29, on the shed and the busy platform: "Keep it".

Green water fixed, 2026-11-29: the engine shades water only where it lies flat, and the bake gave water texels uneven heights (high banks lifted water near the bridge to +3.5 m NAP), so far water failed the flatness test and took the grass. route.py now sets each column's water to one level, the median within 1500 m, smoothed along the line: the engine's own model. No engine change.

Tom, 2026-11-29, on the water: "Keep it".

Tom, 2026-11-29: "Belgian trains", then "lets get some dutch ones in there too". ride.json liveries by route metre: NS from Schiphol (yellow, the blue top, dark window bands, yellow doors, after the VIRM), SNCB from 107.5 km (white, grey lower-deck band, blue skirt line, vermilion doors, yellow cab ends, after the M7). One uniform switches the train shader; a line without liveries keeps its shader text.

Tom, 2026-11-29, on the NS and SNCB trains: "Keep them".

Tom, 2026-11-29: "look up style of road signage in NL", "teh side profile is kind of x shaped", and a photo of a Dutch portal. Dutch gantries from the Schiphol end up to the SNCB livery mark: each end an A of two box legs under a V plate, an X seen side-on from the train; a deep box truss of tube chords and Warren zigzag webs; square matrix signs one lane apart under the truss, 100 in a red ring. Every third Dutch gantry carries the blue signs in front of the truss, with ribbed aluminium backs. The Belgian square lattice stays as it was.

Tom, 2026-11-29: "can we get NS and NMBS logo on the window depending on which direction we're taking -- variable can be NS or NMBS train". The pane's etched railway mark (low right corner, where Zürich shows the SBB mark) follows ride.json `train`: `ns` the NS double arrow, `nmbs` the B in an oval with NMBS SNCB; `?train=` overrides. This ride is `ns`. A ride without the key keeps the Swiss mark, drawn as before.

Tom, 2026-11-29, on the Dutch gantries and the NS mark: "Keep both".

Tom, 2026-11-29: "Motorway lights". Dutch motorway lamps where the NS runs: a pale tapered 12 m mast, an arm that rises 13 degrees, a flat head on the arm's line, cool white LEDs. ride.json `motorwayLit` lights the A4 beside the line (12.5 to 25 km) and the A16 from Breda to the border (97.5 to 105 km); only the mapped motorway's own lamps burn there, no far string. Belgium keeps its sodium lamps. `liveryAt` in world/base.ts now serves the gantries and the lamps.

Tom, 2026-11-29, on the Dutch motorway lamps: "Keep them".

Tom, 2026-11-29: "Stage 2 to Brussels"; stops at Noord, Centraal and Zuid; up to 10 MB; downloads approved. The line runs 194.9 km to Brussel-Zuid (Mechelen unchanged at 170.97 km), via Brussel-Noord and Brussel-Centraal. Brussels heights from the UrbIS DTM (CC0, a WMS GeoTIFF in whole metres; heights.py gains kind 'wms'); the Flemish photo mosaic covers Brussels. Maps 8.75 MB (+0.75). Open: Brussel-Centraal stands in the open, as the engine draws only open-air platforms and the tunnel step keeps 200 m from each station; Brussels reads as farmland, as the building budget and the city field favour the terminus.

## Summary of Changes

Border Run (Grensrit), the second train ride on the Train Ride engine: Schiphol to Brussel-Zuid, 194.9 km, on open Dutch, Flemish and Brussels data. In the Lab, on the slate, stage beta (Tom, 2026-11-30).

Kept by Tom: the aerial strip, E19 detail with true building heights, noise walls and Dutch and Belgian gantries, the Antwerpen-Centraal shed with its busy platform, the green-water fix, NS and SNCB trains, the NS mark on the pane, Dutch motorway lamps, the name and the Lab icon.

Follow-ups, filed 2026-11-30 (Tom: "file beans for future work"): stimming-tc8r (Brussels as a city), stimming-348v (Brussel-Centraal underground), stimming-mu0b (the west window), stimming-upse (northbound ride and the NMBS mark), stimming-y1dt (share card and og tags).
