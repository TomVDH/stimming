---
# stimming-wcjr
title: 'Tarp wrap: far-city model set and skyline'
status: in-progress
type: task
priority: normal
tags:
    - toy:tarpwrap
created_at: 2026-11-30T06:58:15Z
updated_at: 2026-12-14T20:13:26Z
parent: stimming-w7to
---


Procedural geometry for Tarp wrap's far city. Bean stimming-w7to holds the history (crane, towers, bench, the old box city).

Aim: six kinds of fifteen models, each under construction, repair or demolition. Then a new far skyline in tarpwrap/city.js made from them.

- [x] Mid-rises to 15 (balcony repair, timber frame, slip-form cores, podium only, gutted shell, top-down demolition, mast-climber re-clad, modular stack, brick with scaffold, roof extension)
- [x] Tom's verdict on the mid-rises (Tom, 2026-11-30: "go with giants and the other categories"; no model named as weak)
- [x] Giants to 15
- [x] Tom's verdict on the giants, the low-rises, the works and the vehicles (Tom, 2026-11-30: "All pass, do skyline")
- [x] Low-rises to 15
- [x] Works to 15
- [x] Vehicles: three kinds of ten (Tom, 2026-11-30: "we want 3 categories of vehicles too -- splay them out 10 each")
- [x] Baked cards, after Tom's own lean ("probs cards made after nicer renders"); he has not yet judged the result
- [x] New skyline in city.js, makeCity contract kept
- [ ] Tom accepts the skyline in the toy

## State at wrap, 2026-11-30

Tom: "we need to wrap up the scene for now -- this is for now a shader expansion test bed before we expand further".

- The bench holds six building kinds of 15 and three vehicle kinds of 10. Tom passed them all ("All pass").
- The far city is baked cards in `tarpwrap/city.js`. Tom is unsure about it; he has not accepted it.
- The camera rails he asked for landed in `main.js` (commit 5198d0eb, bean stimming-w7to), so he can now test the skyline.
- Open: no crane swings in the far city; near mid-rise cards are flat; low-rises and vehicles are not in the city.
- NEXT: Tom judges the skyline with the rails at Distance near 1, then says what to change.

## 3D city on a street grid, 2026-11-30

Tom, by way of the Tarp wrap session: "ok lets instance all buildings in three d on the current skyline -- we want to have a system for a grid based road network that can slot in the interstices of the building".

- [x] Merger and city shader (`tarpwrap/protos.js`)
- [x] Street grid system (`tarpwrap/roads.js`)
- [x] `city.js` on lots and roads; the cards are gone; makeCity contract kept
- [x] Tom's verdict on the grid (Tom, 2026-11-30: "Grid is fine now"); the 3D buildings themselves are not yet judged
- Open: nothing moves in the far city; vehicles are not on the roads; the frame cost is not measured on a slow machine.

- Tom, 2026-11-30: "grid looks weird". He did not say what. My reading: black street bands as wide as buildings, and block sizes that jumped between districts (worse at his stored Distance of 3). Reworked: blocks double from 55 to 880 m, streets 9 to 30 m, tall buildings claim squares of blocks, streets carry sodium light. Not yet confirmed by Tom.

- [x] Three LODs for every model (Tom, 2026-11-30: "lets get 3 building LODs for all of these"): `lodOf` in protos.js, a LOD row on the bench, a fixed LOD per building in the city (25 at LOD 0, 50 at LOD 1, 164 at LOD 2; 1.6 million triangles, was 2.4)
- [x] Tom's verdict on the LODs (Tom, 2026-11-30: "LODs pass")

- [x] Vehicles on the streets (Tom, 2026-11-30: "Vehicles on streets"): about 3,000, driven by the shader from the page's clock; some parked
- [ ] Tom's verdict on the traffic

- [x] Front row (Tom, 2026-11-30: "can we have a couple of buildings the detail level of the buildings up front to accompany the street so we can do an epic and cinematic pan up?"): Slab tower, Roof extension, Steel frame as full models beside the hero block; their cranes swing
- [x] Tom rejected the front row (2026-11-30: "I am talking buildings the SAME fidelity as the very first building this ALL started with"); it is removed. The Tarp wrap session built hero-grade neighbours in its own files.
- Tom, 2026-11-30, on the props: "all the emitters look fucking low quality as fuck". Not yet redone.

- [x] Twelve props for the air (Tom, 2026-11-30: "can we also get atmospheric props in the procedurals? skylights -- sky lasers -- emitters etc ... we want at least 10"): `tarpwrap/atmos.js`, an Atmos kind on the bench, 36 placed in the city
- [x] Tom's verdict on the props: low quality; pulled from the city (2026-11-30: "Pull props for now"). `PROPS` in city.js is false. They stay on the bench.
- [ ] Redo the props at a higher quality
- Tom, 2026-11-30: "this is the final step for tonight before we commit to our proof of concept; this entire thing will be expanded later".
- Tom asked why the sky is black. His stored Sky dial is 0 (main.js owns the sky); the city's cloud fade dissolves tower tops into that black.

- [x] Distant skyline only (Tom, 2026-11-30, by way of the Tarp wrap session: "take out the intermediaries in the city -- and just have a distant skyline -- lets get the street arranged a little"): `DISTANT` in city.js keeps tower, downtown and giant districts; near and mid are switched off. The hero street is the Tarp wrap session's (`tarpwrap/street.js`).
- [ ] Tom's verdict on the distant skyline
