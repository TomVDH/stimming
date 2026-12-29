---
# stimming-nh4a
title: 'Contour map: first-wave review pass'
status: completed
type: feature
priority: normal
tags:
    - toy:contour
created_at: 2026-12-13T20:27:28Z
updated_at: 2026-12-14T01:49:12Z
parent: stimming-e74b
---

Tom's 2026-12-13 review asks for Contour map (contour/). Answers in stimming-e74b, with the duplicates override: new colourings are bathymetric, slope, geology; forbidden 'flood the world' becomes drain the oceans.

Exists already: Brush slider (cursor size), Raise/Dig/Smooth, sea flood, lakes, rivers, hypsometric tints.

## Checklist
- [x] Brush: [ and ] keys, size readout on the ring
- [x] Better water: stream network by flow, rivers widen with flow, silt plumes at mouths (no carving: it would feed back into the fill)
- [x] Colourings: Elevation, Bathymetric, Slope, Geology (Settings choice, M key), legend
- [x] Zoom: wheel and pinch, 0.6x to 6x about the cursor; pan by middle-drag, Space-drag, two fingers; 0 resets
- [x] Tools tray with a Forbidden group: Lava, Meteor, Drain the oceans
- [x] New: a tray of land kinds: Coast, Continent, Archipelago, Open sea
- [x] Globe: zoom out past 0.55x eases into a globe; drag turns it
- [ ] Edu: map-reading cards (catalog kit)
- [ ] Strangereal egg: rare default, own outline, credit in help and CREDITS.md (Tom confirms before ship)
- [x] docs/toys/contour.md current

- [x] Globe: zoom in anywhere; the sheet becomes that place (non-egg worlds)

## Beta (Tom, 2026-12-13)
Contour stays in beta. Now: iron out the globe-to-map transition inside the current setup, then a final controls pass.
- [ ] Transition: crossfade two true images, no warp or wobble
- [ ] Controls: final pass
- [ ] Start-up: link the globe program after the first frame (cold start 8 to 11 s on D3D11)
- [x] Bar cleanup: Map tray, Drain in Forbidden, five keys on the bar
- [x] Persistence: edited sheets stay on the planet; Re-roll on the globe
- [x] Overlays hide while the view bends

## Upcoming (not now)
- [ ] Cursor: the toy has no cursor of its own; adopt the shared default once the cursor lab settles (stimming cursors session)
- [ ] UX pass: what each tool does, feedback on globe vs map, Re-roll and New discoverability
- [ ] True 3D globe: perspective camera descends to the surface; the map becomes a small flat tile (~3 deg); zoom range about 100x
- [ ] Interactions: lava meets water (steam, black glass, new coast); meteor in sea or lake (ring wave, run-up, rim breach); a spilling lake erodes its outlet and floods; meteor into lava throws spatter
- [ ] Stored sheets survive a reload (IndexedDB)
- [ ] Edu: map-reading cards (catalog kit)
- [ ] Build automatic module version stamps (shared bean)

## Summary of Changes
Contour map is in beta. Brush keys, better water, four map colourings, zoom, the Forbidden tools, New land kinds, and a globe. Off the egg, the globe zooms to the map about the cursor as a crossfade of two true images. A worker cuts and streams planet-anchored sheets. Edited sheets persist on the planet. The globe offers Re-roll. Moved to the Upcoming list or a later pass: the controls pass, start-up, edu cards, the cursor and the UX pass. The Strangereal egg item is Tom's own work, already shipped.

Open items move to stimming-rq1e.
