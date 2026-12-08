# Planetarium: Jupiter's four big moons

Status: in progress: steps 1 and 2 done (Io, 2026-12-07) · Bean: Io `stimming-qxgu` (done), its plumes `stimming-5gax`; Europa, Ganymede, Callisto get theirs on Tom's yes · Plan: `docs/plans/planetarium.md` · Epic: `stimming-f492`

Tom, 2026-12-06: "io for jupiter", then "Yes, plan moons" (to planetarium-jupiter: the Galilean moons' sub-views).
Io, Europa, Ganymede and Callisto become sub-views of Jupiter, as Titan is of Saturn. They appear inline when Jupiter expands in the World ribbon. Each keeps one face to Jupiter. On a moon the eye rides the orbit, so Jupiter stays in the frame (Tom: 'Ride the orbit').

## The values

| Moon | Distance (km) | Radius (km) | Period (d) | Jupiter in its sky |
|---|---|---|---|---|
| Io | 421,800 | 1,821.5 | 1.769 | 19.5° across |
| Europa | 671,100 | 1,560.8 | 3.551 | 12.2° |
| Ganymede | 1,070,400 | 2,631.2 | 7.155 | 7.7° |
| Callisto | 1,882,700 | 2,410.3 | 16.689 | 4.4° |

Distance and radius: JPL Solar System Dynamics. Inclinations are under 0.5° to the Laplace plane.
Periods: the sidereal periods from Wikipedia. JPL's mean-element table prints a different period column (Io 1.7627 d); the build checks it against JPL's mean motion first.

## The order

One visual change at a time. Tom judges each one live before the next.

| Step | Change | What Tom sees |
|---|---|---|
| 1 | Jupiter's four moons as points (`satellites.ts`) | On Jupiter's pull back: four lit dots with names, as Saturn's seven |
| 2 | Io | Expand Jupiter in the World ribbon and pick Io. Jupiter stands beside it, 19.5° across |
| 3 | Europa | |
| 4 | Ganymede | |
| 5 | Callisto | |
| Later | With planetarium-jupiter: moon shadows on Jupiter's clouds, and moons going dark in Jupiter's shadow | |

## The looks

Procedural first, as Titan. A guide map comes only with Tom's yes for each file and a `CREDITS.md` row (the USGS mosaics from Voyager and Galileo are the candidates).

| Moon | First look |
|---|---|
| Io | Done: the USGS colour mosaic, with Tom's yes (`maps/io.webp`), tinted toward Galileo's true colour |
| Europa | Pale ice crossed by long red-brown cracks; mottled chaos patches |
| Ganymede | Dark old ground cut by bright grooved bands; pale frost at the poles |
| Callisto | Dark ground thick with small bright craters; Valhalla's bright rings |

## The ride on Jupiter's moons

Jupiter is large in these skies. From Io it spans about three quarters of the frame's height.
The ride places Jupiter by its size, so its disc clears the moon's disc. From Io, part of Jupiter runs out of the frame: a large lit curve along one side. From Callisto it is a small disc in the corner, as Saturn is from Titan.

## Card, article, cuts

- Io's card rows and article are ready (planetarium plan session, 534681b7). Europa, Ganymede and Callisto need card rows and articles from that session.
- Two cuts per moon, after real photographs: for each, a full disc after Galileo's portraits, and one with Jupiter behind it. Each cut's label is checked against its photograph at build.

## Cost and files

- Each moon is one small material file (`world/io.ts` and the others). Io wears a map; the others start procedural.
- Jupiter's clouds keep moving on a moon's view (its home is Jupiter), at the same cost as Jupiter's own view.
- Shared hunks: `bodies.ts` (entries, `MOONS.jupiter`), `satellites.ts` (`SATS.jupiter`), `facts.ts`, `cuts.ts`, `view.ts` (`FRAME`), `ui/glyphs.ts`, `main.ts` (the globe chain).
- Not touched: `jupiter.ts`, `jupiterbands.ts` (planetarium-jupiter).
