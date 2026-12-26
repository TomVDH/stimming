---
# stimming-5kr3
title: 'Shader bench: the Systems view, Sky and weather on Albedo (plan step 7)'
status: in-progress
type: task
priority: normal
created_at: 2026-12-25T19:18:46Z
updated_at: 2026-12-26T08:04:11Z
parent: stimming-sluc
---

Plan step 7 (Tom, 2026-12-25: "Ok"). The Systems view replaces All together: one scene (Albedo), the system's root rows on top, one switch per module, the wire diagram of the system. A module that is off is not loaded.

Found on the first read (2026-12-25), before any build:
- Albedo holds four of the system's eight modules today: Daytime, Weather, Cloud deck and the air fog. The Weather card already shows them with Time of day, Storm and Fog.
- Albedo does not hold the other four: World precipitation, Wet ground, Pane drops, and the shared Water (its bay is the scene's own sea material).
- Albedo is wired by hand through shared/bay-light.ts, not through makeSkyWeather(). bay-light.ts belongs to the Environment system work (stimming-vqjw).
- The cloud deck is built into the scene's sky, city shadow and fill light. It cannot be 'not loaded' without a change to the scene.

So the view needs new pictures on Albedo, one module at a time, each for Tom to judge:
- [x] Tom picks the order
- [x] The view's shell: a Systems row in the picker, Albedo, the three root rows, the system's wire diagram
- [ ] Albedo takes its signals from makeSkyWeather() (with the stimming-vqjw chat)
- [x] Rain over the terrace (World precipitation), with its switch
- [ ] Snow over the terrace
- [ ] The wet terrace (Wet ground), with its switch
- [ ] The shared Water in place of the scene's own sea, or a decision to leave it
- [x] Pane drops, or a decision to leave them out of this scene
- [x] WebGL2 backend
- [ ] WebGPU: rain and the pane (needs a shared/ change)
- [x] All together retires (index.html, shared/environment.js stays for its toys); closes stimming-siye
- [ ] Tom looks

## 2026-12-25: first slice built

- New card `skyweather` in a new Systems family, on Albedo, WebGL2. Rows: Time of day, Storm, Fog, Vancouver June sun, View. Conditions buttons. A Modules row with one switch: Rain.
- `throughSkyWeather()` in `shaderbench/scenes/throughgl.ts` makes `makeConditions()` and `makeSkyWeather()`. Rain joins as `precip` when its switch is on; `bench.js` and `precipfield.js` load then. `pfRain(now.rain)` sets the drops.
- `bench.js`: a host can give the sky's light on the drops (`sky`). The system gives the mean of `ambient`.
- The scene's own hour, cloud and fog still come from `bay-light.ts`, from the same Storm and Fog rows. Albedo does not take them from the system yet.
- Seen in the pane: Rain and Storm conditions, the switch off and on. Not seen: Compare, the phone width.
- Not built: pane drops (needs a target between two bench passes), wet terrace (Wet ground has no TSL half), shared Water in place of Albedo's sea, WebGPU rain, the wire diagram, All together's retirement.

## 2026-12-26: Pane drops joined

- A second switch, Pane drops, off at first. It joins `glass`: `paneRain` sets Drop amount, `paneMist` sets Condensation, the wind slants the runs through `wetGlassMotion()`.
- `bench.js`: a host can put rain under the pane (`v.rain`). The drops go on the scene target, and the pane reads that target. No new target was needed.
- Seen in the pane: pane over rain at Rain and at Storm, pane alone at Storm. Not seen: Compare, Fog and Mist with the pane, the phone width.
- At Storm the pane is heavily misted and the runs lie near flat. That is what the system's signals give at wind 14 m/s. Tom judges it.

## 2026-12-26: wire diagram

- The card's Wiring tab shows the whole system: Weather, Daytime and the system clock above, the system, then its six modules with the signals each takes. `systemWiring()` in `shaderbench/wiring.js` reads it from the fronts and `SYSTEMS`.
- The Fog front is now in the Wiring tab's fronts, so the driver cards list Fog as a taker.
- The copy block joins every module.
- Checked through the page's DOM (10 boxes, no text past the edge, no console error). The pane was hidden, so no picture was seen.

## 2026-12-26: All together retired

- `shaderbench/index.html`: the view, its panel, its looks, its switch cards, the Open sea scene, the frame timer and the look checksum are gone (221 lines). The page opens on a card; a stored All together view opens the last card.
- More holds All checks only. The glass check still draws `shared/environment.js` on the GLSL harbour scene, which the page never shows. The check gave 1 step, 0 % of pixels, after the cut.
- `shared/environment.js` is not changed: its toys use it.
