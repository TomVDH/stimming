---
# stimming-jgxb
title: 'Space band: Villeneuve brut round, monochrome, on the three preview sheets'
status: in-progress
type: task
created_at: 2026-12-08T06:43:16Z
updated_at: 2026-12-08T06:43:16Z
---

Tom, 2026-12-07: "do one more round for each -- in a villeneuvian brut style -- possible monochrome". A preview round only: the toys keep their colour drawings.

One treatment over every drawing, with ?brut on each sheet: luminance only (weights 0.3, 0.48, 0.32, so blue worlds keep some light), a hard tone curve that crushes the blacks and rolls off the highlights, a faint bone-silver tint, and grain at hero and tile size.

Files: planetarium/icons-preview.html, starchart/drawings-preview.html, deepfield/drawings-preview.html.

- [x] The brut filter and the Colour / Brut links on the three sheets
- [ ] Tom reviews; if a set goes brut, per-object exposure so stars of different colours stay apart

## Redirect (Tom, 2026-12-07: "these are just black and white versions -- brut is a complete redesign -- in line with the signal stim design style")

The filter round is gone. Signal Brut is a new drawing grammar, from DESIGN.md's flash box: flat white and one ink on the dark ground, the lit part of a body flat white with its features cut out in dark, hatching for the dusk, halftone for a glowing face, hairlines for rings, corona and fields, flat diamonds for spikes, corner ticks for the frame. No blur, no gradient, no glow. One accent per object in its own colour.

- [x] Brut kit and a pilot of 14: Earth, Jupiter, Saturn, Moon, TrES-2b; Sun, Sirius, Betelgeuse, Gargantua, Pulsar, Crab; Milky Way, Hoag's Object, Sombrero. The rest show an empty frame under ?brut.
- [ ] Tom reviews the pilot; then the other 70

## Mono kept (Tom, 2026-12-07: "keep the black white variants in the originals")

- [x] Each sheet has three views: Colour, Mono (?mono, the filter treatment) and Brut (?brut, the redesign)

## Stimming colours (Tom, 2026-12-08: "lets attempt at using the stimmings colours in these icons -- though im not particularly convinced")

- [x] ?mark: each brut drawing trades its white for one wordmark letter colour, in wordmark order along the tray; accents and greys stay
- [ ] Tom decides: by order, by the object's own hue, or not at all

## Master sheet (Tom, 2026-12-08: "lets also have a master sheet which loads all three toys")

- [x] starchart/space-sheet.html: the three sheets in one page, one view switch for all

## Mono boost (Tom, 2026-12-08: "give a slider for brightness boost when on mono bc a lot are too dark")

- [x] A Boost slider (x1 to x3, default x1.6) in Mono on each sheet and on the master sheet; one value kept in the browser
- [x] The boost is an exposure lift inside the Mono filter (a gamma before the curve), not a CSS brightness after it (Tom, 2026-12-08: "the brightness crushes the icons rather than flatly elevating exposure")

## The full set (Tom, 2026-12-08: "now do brut in all colours -- that seems promising -- ... start with planetarium -- give them great care -- work in batches of 5")

- [x] Planetarium batch 1: Mercury, Venus, Mars, Uranus, Neptune
- [x] Planetarium batch 2: Pluto (a true heart curve), Phobos, Io, Europa, Ganymede
- [x] Planetarium batch 3: Callisto, Rhea, Dione, Enceladus, Titan
- [x] Planetarium batch 4: Triton, KELT-9b, LTT 9779b, WASP-12b. Planetarium: all 24 in brut
- [x] Star Chart batch 1: Proxima, Epsilon Eridani, J1407b, XX Trianguli, Procyon
- [x] Star Chart batch 2: Fomalhaut, S5-HVS1, Vega, Regulus, Zeta Ophiuchi

## Own colours (Tom, 2026-12-08: "do one in the full appropriate colour range you would use for any of these icons")

- [x] ?tone: each brut drawing in three tones of its object's own colour from the toys' data (light, mid, dark of one hue); accents stay. On every sheet and the master sheet
- [x] All 84 objects drawn in brut (Planetarium 24, Star Chart 51, Deep Field 9)
- [x] Corner ticks are sheet chrome only: a drawing draws them only when the sheet sets c.frame; an exported icon never has them (Tom, 2026-12-08)
- [x] Star Chart batch 3: Arcturus, Polaris, Hubble V1, Rigel, Mira
- [x] Star Chart batch 4: R Leporis, Thorne-Zytkow, VY CMa, WOH G64, Stephenson 2-18
- [x] Star Chart batch 5: WISE 0855, Luhman 16, T Tauri, Beta Lyrae, VFTS 352
- [x] Star Chart batch 6: WR 124, WR 140, Epsilon Aurigae, Eta Carinae, Gaia BH1; long spikes keep a slim width
- [x] Star Chart batch 7: SGR 1806-20, Ring Nebula, Sirius B, Cygnus X-1, Sagittarius A*
- [x] Star Chart batch 8: 3C 273, Powehi, V838 Monocerotis, Quasi-star, Earendel
- [x] Star Chart batch 9: Przybylski's star, Mothra, UHZ1, MoM-z14, Einstein Cross. Star Chart: all 51 in brut
- [x] Deep Field batch 1: Andromeda, Pinwheel, M87, IC 1101, Cartwheel
- [x] Deep Field batch 2: the cosmic web. Corner ticks moved to the sheet: it frames every brut drawing; no drawing draws its own
- [ ] Polish from the pilot: the Milky Way's bar and arms, the Sombrero's bulge
- [ ] Tom picks the colour view (own colours, Stimming's colours, white) and whether brut goes into the toys

## Planetarium approved (Tom, 2026-12-08: "can we take off the atmosphere semicircles behind a toggle here -- Planetarium icons are approved")

- [x] Air arcs: brut's atmosphere arcs (limb arcs, Venus's dashed ring) behind an Air switch, off by default, on the Planetarium sheet and the master sheet; Titan's full haze rings stay
- [x] Planetarium's 24 brut drawings approved
- [x] In the toy (Tom, 2026-12-08: "get planetarium w/o air arcs in the toy"): planetarium/src/drawings.ts is the brut set in own colours, no air arcs, no ticks; the tray and the bar draw it
- [x] Air for the stars and extras (Tom, 2026-12-08: "we want no air arcs for the suns too -- sometimes there's extra objects like w rigel etc that we don't want"): bsun's corona rings and flare line, off-limb arcs, and side objects (partners of Rigel, Sirius, Procyon, Polaris; Rigel's nebula; Sirius A's rings in Sirius B; Andromeda's M32 and M110; the Cartwheel's companions; IC 1101's cluster; Hoag's background galaxy) are class air, behind the switch now named Air and extras
- [x] Test (Tom, 2026-12-08: "the black white brut icon will make an appearance on top of the article card view -- as a test"): Planetarium's article shows the white brut drawing beside its orbit mark; toy side only, through the article's figure option
- [x] Cosmic web redrawn (Tom, 2026-12-08: "brut cosmic web has to be redone"): voids as Voronoi cells in a circle, galaxies strung on hairline filaments, three clusters ringed
- [x] Star Chart in the toy (Tom, 2026-12-08: "add star chart icons too"): src/drawings.ts is the brut set in own colours, no air or extras; the article shows it in black and white, as a test
- [x] Deep Field in the toy (Tom, 2026-12-08: "deep field as well"): src/drawings.ts is the brut set in own colours, no air or extras; the article shows it in black and white, as a test
- [x] Tray tiles rest in black and white; hover flashes a white silhouette open from the centre, then the colours; the pick holds colour (Tom, 2026-12-08: "have the mono brut icons and upon hover they fill out with the colour"). Planetarium, Star Chart, Deep Field
