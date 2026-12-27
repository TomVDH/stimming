---
# stimming-j3st
title: 'Shader bench: one card layout, first on Clouds'
status: completed
type: task
priority: normal
created_at: 2026-12-25T02:29:07Z
updated_at: 2026-12-27T06:54:15Z
parent: stimming-sluc
---

The standard card layout (Head, Picture, Tune, Wiring, Toys, Copies) and control kinds, on one card first. Tom looks, then the next card. Head shows role, family and backends with WebGPU first. Scene is the first chip row. One-off UI today: rows.js daytime() and water(), flaregallery.js, card chips in cards.js, pinned scope, Version row, wired rows.

- [x] Clouds card (built and pushed: head, Scene row, labels, units, tips)
- [x] Weather card (built and pushed)
- [x] Daytime, Water, World precipitation, Pane drops
- [x] Each other family, one at a time

Daytime, 2026-12-24: on the standard. Scene row is Albedo and Field; the Dockyard pick is gone and Field is the fallback. Front labels: Time of day, Clock ease, Lamp fade-in, with plain tips; the same words now show in toys' Dev sheets. Option tips for View, Airplane, Sky, Clouds. Checked in the pane: both scenes draw. Tom looks. Next: Water.

Water, 2026-12-24: tips rewritten to the standard in the front (16 tips, none over 100 characters, no file names); option tips for Sea model, Rogue waves, Crest lean, Roller lulls, Spindrift, Foam model, Sea mesh, Earth curvature; test scene labels Camera yaw, Camera pitch, Camera distance; Speed and Exposure show as a multiple. Lake and Sea both draw in the pane. Owed: option tips for Palette and the four size pickers; the head line still shows files, because the fronts name no backends (stimming-rh6w). Tom looks. Next: World precipitation.

World precipitation, 2026-12-24: labels hold no unit; the units stand in the front (m/s, mm, m, rad/s, ms), so Albedo's and Volcano's Dev sheets show them. Scene row is Albedo and Night street; the Dockyard pick is gone here (withScene takes dock: false). All withScene cards: Scene tip 'The test scene.', option tips for View and Airplane. Both scenes draw in the pane. Tom looks. Next: Pane drops.

Pane drops, 2026-12-24: Scene row is Albedo and Field, no Dockyard. Tips name no file and no toy; Condensation shows in %, the simulated Rain and Condensation as a multiple. The card draws on Albedo in the pane. Owed: the toy-call rows (Train Ride controls, Window seat) still hold units in their labels, 'Train speed (m/s)'; they come from the toys' wiring, not the front. Tom looks. The Sky and weather family is done; next family on Tom's word.

Lens, 2026-12-24 (picture chain, first card): four long tips cut to the rule in the front; option tips for Coating and Spike source now stand in the front; Scene row is Albedo and Test chart on Lens and Film (they share one scene part), no Dockyard; Test chart is the fallback, seen working when one file fetch failed. Lens draws on Albedo and on the chart in the pane. Owed: option tips for Flare type and the chart's light switches. Tom looks. Next: Bokeh.

Bokeh, 2026-12-24: Albedo is its one scene, so the Scene row is gone; it shows only when the card has fallen back to the harbour, as the way back. Front: Focus is Focus distance; tips hold no unit words. Option tips for View and Output. Draws on Albedo in the pane. Tom looks. Next: Glow.

Glow, 2026-12-24: it met the tip and unit rules already. Scene row is Albedo and Test card, no Dockyard; one tip reworded. Draws on Albedo in the pane. Tom looks. Next: Film, then Grade.

Film, 2026-12-24: it met most rules already. Option tips for Recording medium and Shutter exposure stand in the front; percentages read '40 %' in Film and Lens; Exposure shows EV in Dev sheets; two tips lose their unit words. Draws on Albedo in the pane. Owed: stock, gauge and sensor hints stay on the card, because they live in stock.ts and the front does not import it. Seen: the Film card shows Lens's Flare source row and Flare gallery, from the scene part the two cards share; Tom decides if they belong on Film. Tom looks. Next: Grade.

Grade, 2026-12-24: Scene row is Albedo and Grading chart, no Dockyard; the chart is the fallback. Two long tips cut. Option tips for Tone curve and Overlay stand in the front, with no file or function names; Framing has option tips. Draws on Albedo in the pane. The picture chain is done: Lens, Bokeh, Glow, Film, Grade. Tom looks. Next family on Tom's word.

Smoke, 2026-12-24 (smoke, gas and fire, first card): Scene row is Albedo and Gradient, no Dockyard; the light's angles show in degrees; one tip reworded. Draws on Albedo in the pane. Tom looks. Left in the family: Fluid 3D, Billows, Explosion, Fire, Jet exhaust.

Fire, 2026-12-24: it met the rules; it keeps its own burner scene. Cooling, Smoke dissipation and Velocity damping show '/s'; Brightness is now Intensity, the standard's word. The card loads with the new label in the pane; no still taken, the pane was hidden. Tom looks.

Billows, 2026-12-25: it met the rules; own smoke column scene. Two tips lose their unit words. Wiring tab shows. Seen in the pane.
Fluid 3D, 2026-12-25: it met the rules; own gas box scene. Velocity damping shows '/s'. The front names both backends, so the head shows role, family and backends. Seen in the pane. Tom looks.

Explosion, 2026-12-25: words and units only, no look changed. Cooling rate and Fallout rate show '/s'; one tip loses its unit words. Every Time of day and View pick has a tip; the five knobs that stand as buttons have tips. Yaw and Pitch are Camera yaw and Camera pitch, as on Water. Seen in the pane: the desert blast by day and the picks' tips. Not seen: the folded groups, the other kinds. Tom looks.

Jet exhaust, 2026-12-25: its one long tip is short now, so it leaves the test's exception list. Percentages read '45 %'; Spread shows a slope in %; Time scale shows ×; Brightness is Intensity, as on Fire. Seen in the pane: the jet draws, the Jet group shows the units. Open: the head shows the file name (the front names no backends: the module is WebGPU only, and the field wants both); Jet hover's own Dev rows still say Brightness (stimming-4q7u). Tom looks.

- Light cards (Tom, 2026-12-25: "Light cards"): Flash guard, Gobo, Scene GI, Screen-space GI and reflections. Tips are one sentence with no unit words; every choice has a tip (leaf types, switches, filters, outputs, views); the test scenes' rows read Camera yaw, Sun intensity, Lamp intensity. No module label changed, so no toy's Dev sheet label moved. Seen in the pane: Gobo and Flash guard draw; Scene GI and Screen-space GI build their panels; their pictures were not seen (the pane was hidden, and the server dropped requests).

- Film cards (Tom, 2026-12-25: "Film cards"): Spacecraft camera, Burnt-in titles, CRT screen, Operator camera. Operator camera leaves the test's two exception lists: its units stand in the front (×, s, /m), and its long tips are short. Every camera and filter of the Spacecraft camera has a tip (PROBE_LOOK_TIPS, PROBE_BAND_TIPS in probecam.ts, from the file's own source notes). Burnt-in titles shows lengths in ‰ of the frame height. The five flare types have tips in the Lens front. Seen in the pane: all four cards build; CRT and Spacecraft camera draw. Open: Spacecraft camera still has two-sentence tips, and its counts have no unit.

- Fog (Tom, 2026-12-25: "Go on to Fog"): it leaves the test's two exception lists. Units stand in the front (m, %, ×), the labels lose "(m)", "Height" is "Thinning height", no tip names a function. The front takes key, keyColour, ambient, wind and time, and works with Weather and Daytime. Seen in the pane: Whiteout's scene draws on WebGPU; the Wiring tab shows the five signals.

- Glass family (Tom, 2026-12-25: 'Glass cards'): the family holds one card, Pane drops; this is its second pass. Tips are one sentence. The three calls have tips. The Train Ride rows lose their units from the labels: a toy's wiring rows can carry units now (DevCall.units in devrows.js; panel.js shows them). Seen in the pane: Train speed 27.0 m/s, Time in rain 30 s.

- Caustics (Tom, 2026-12-25: 'Go on to Caustics'): tips are one sentence; the disc switch has option tips; Yaw is Camera yaw. The front takes the key light (draw({ light })) and works with Water. Seen in the pane: the panel and the Wiring tab. The picture was not seen (hidden pane).

- Opal (Tom, 2026-12-25: 'Go on to Opal'): tips are one sentence; each stone has a tip; units stand in the front (multiples and percentages); the scene name is Cabochon; the front takes the key light. Seen in the pane: the stone, the panel, the Wiring tab.

- Scene names (Tom, 2026-12-25: 'Fix scene names'): the ten lower-case scene names in cards.js start with a capital now. The sheet layout does not show the name on screen; the old card head holds it.

- Photon2D (Tom, 2026-12-25: 'Go on to Photon2D'): tips are one sentence; each choice option and each setup has a tip; Exposure, Wave overlay and Warm-up time show as a multiple. Seen in the pane: the prism, the Picture group and the option tips.

- Volume noise (Tom, 2026-12-25: 'Go on to Volume noise'): the size tip is one sentence (the memory figure shows the cost); the channel tips are plain words; Slice shows as a percentage and Tiles as a multiple. Seen in the pane: the three channels and the Texture group.

- Bloom, grade and depth of field (Tom, 2026-12-25: 'Go on to the bundle'): tips are one sentence and name no function; the blur kernel's two options have tips; the front needs Flash guard. The card leaves the test's tipCode list, which is empty now. Seen in the pane: the panel and the Wiring tab; the picture was not seen (hidden pane).

## Summary of Changes

Every card is on the one layout: head with role, family and backends, the Scene row first, labels without units, units in the front, short tips, option tips. The notes above list each card. Tom named each next card or family himself (2026-12-24 and 2026-12-25); he gave no separate sign-off per card. What is left stands in stimming-12le (words and units), stimming-ep8b (tips) and stimming-g8pa (old and doubled cards).
