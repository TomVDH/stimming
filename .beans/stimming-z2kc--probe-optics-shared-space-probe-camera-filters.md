---
# stimming-z2kc
title: 'Probe optics: shared space probe camera filters'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-07T04:14:10Z
updated_at: 2026-12-07T09:01:00Z
parent: stimming-f492
---

Tom, 2026-12-06: "we want video filtres that are baesd on the optical insturmets carried by the great probes of the last 50-60 years -- poneer 11 -voyager 1 - cassine, galileo etc -- even the very early ones".
Then: "I am talking about the tv tube cameras -- or the ones tha tcarried fil and had it developed aboard -- soviet probes tec". Then: "no name them after the probe or the imaging equipment -- the CCDs are in". Scope: every era; each filter is named for its probe or camera.

A shared module of video filters for the space band: Star Chart (raw WebGL2), Planetarium and Deep Field (three.js WebGPURenderer).
Each filter makes the picture look as it would through one historic probe camera.

Plan: `docs/plans/probe-optics.md`.

## Checklist
- [x] Research the probe cameras, with sources
- [x] Pick a first set of filters
- [x] Design the module for both renderers
- [x] Write the plan
- [x] Tom picks the filters and says yes (Voyager first)
- [x] Tom picks the first toy (Planetarium)
- [x] Build the module in `shared/`: look table and the TSL path
- [ ] GLSL twin, FX lab card with the parity check (when Star Chart adopts it)
- [x] Dev rows in `shared/devrows.js`
- [x] Wire into the first toy: Settings › Camera in Planetarium (Tom, 2026-12-06)
- [ ] Tom judges Voyager ISS live
- [ ] One filter at a time, each judged live by Tom

- [x] All ten looks built in one engine; checked in the pane (Tom, 2026-12-06: "go ehad one by one")
- [x] Dev › Probe camera steps the cameras; each keeps its own knobs (Tom, 2026-12-06: "toggle throug hthe diff presets so that we can edit per preeset")

- [x] Dev rows are the look's own values: each preset fills all of them, in four groups (Tom, 2026-12-06: "key in all the prests to these parametrs")

- [x] Ten more cameras from Gemini's photo research: Explorer 6, TIROS-1, ATS-3, Zond 7, Viking Orbiter, Vega TVS, NEAR MSI, MGS MOC, LORRI, EPIC (Tom, 2026-12-06: "can we get more probe cameras pls")
- [x] Wavelength filter, its own control (Tom, 2026-12-06: "a wavelenght filter for all commonly imaged wavelengths")

- [ ] Tom picks each world's intro image from the draft map (docs/plans/probe-optics.md, Section 8)

- [x] First light in Planetarium: Venus glides in through Mariner 10 in UV, then dissolves to live (Tom, 2026-12-06: 'Venus, Mariner 10 UV')

- [x] Deep Field adopts the cameras and filters, rows from shared/probeui.js (Tom, 2026-12-06: 'yes')
- [x] Single bands and composites: Sodium D; Colour infrared, Methane composite, Hubble palette, Enhanced colour, UV false colour; a band is three rows of weights (Tom, 2026-12-07: 'lets do single band and composits pls')
- [x] Lyman-alpha, thermal 10 µm and 5 µm hot spots, on a disc mask from Planetarium's depth (Tom, 2026-12-07: 'Yes, build them')
- [ ] Tom judges the disc bands live
- [x] Radar 12.6 cm: Venus shows Magellan's radar map; Thermal IR checked on Earth; the Dev store keeps edits only (Tom, 2026-12-07: 'Go for radar and thermal IR')
- [ ] Star Chart: GLSL copy of the passes, then Settings rows. Paused (Tom, 2026-12-06): stimming-y7sc; a three.js port may come first
