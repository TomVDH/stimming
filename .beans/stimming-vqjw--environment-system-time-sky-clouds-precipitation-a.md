---
# stimming-vqjw
title: 'Environment system: time, sky, clouds, precipitation and weather in step'
status: in-progress
type: epic
priority: normal
created_at: 2026-12-18T07:41:57Z
updated_at: 2026-12-25T01:50:45Z
---

Tom, 2026-12-17: status of the shared Time of Day, Sky, Clouds, Precipitation and Weather modules and their sync; "We should have beans out for something like this". Sits beside stimming-3s8z (shared modules: clean, standard, testable).

The modules work alone. Each toy wires them by hand. Two time-of-day paths exist: daytime.js (staged clock, 13 toys) and sunmoon.js + atmosphere.js (physics; Tarp wrap, Albedo).

| Area | Modules |
|---|---|
| Time | daytime.js, sunmoon.js, atmosphere.js, air.js |
| Sky | sky.js, skybake.js, ocean-sky.ts |
| Clouds | clouds.js, clouddeck.ts, cloudnoise.js |
| Precipitation | precip.js, precipfield.js |
| Weather and haze | weather.js, fogvolume.js |

Related beans under other parents: stimming-49gz (Weather and Daytime drive other modules), stimming-c4o4 (devrows roots), stimming-f5gv, stimming-o8pk, stimming-n305, stimming-91ln (stage cards), stimming-abwj (clouddeck on r187).

## Audit, 2026-12-24

Tom: 'does volacno already use shared tod and cloud layer -- precipitation too? [...] among albedo, flare stack etc -- and tarp wrap to be the ones that really test our weather synchronciity betwene modules -- I am still not confident that we properly got this done, over with and documented for re-use'. Test toys: Albedo, Flare stack, Tarp wrap, Volcano. Read from the code, not watched in motion.

| | Time | Clouds | Rain | Weather value | Wind |
|---|---|---|---|---|---|
| Albedo | daytime + atmosphere, through bay-light.ts | clouddeck.ts | precipfield | bayWeather() | rain on windAt(); clouds at a fixed 12.6 m/s, 18 degrees off |
| Flare stack | daytime (dayClock) | its own volume on volnoise | precipfield | weather(k, fog) | sea, rain, flames on windAt(); clouds at a fixed 7.4 m/s, against the wind (flarestack/src/scene/sky.ts:100) |
| Tarp wrap | sunmoon + atmosphere | its own flat layers on clouds.js helpers | precipfield | fog only: weather(1, { fog }) | its own formulas for tarp and rain; clouds at a fixed pace |
| Volcano | none: a fixed blue hour | its own; clouddeck.ts on a Dev row, fixed cover | none | none | its own Wind slider for ash |

Gaps: no module takes one state and gives all the others their values (bay-light.ts does it for Albedo alone); clouddeck.ts takes no wind (stimming-mrrw, paused); two time paths; no guide; tests check weather() and windAt() alone, never a toy.

Tom, 2026-12-24, after the nuke: 'Shared weather'. Steps: one shared state (shared/conditions.ts); the cloud deck takes its wind; Albedo first, then Flare stack, Tarp wrap, Volcano, each after Tom's look; a test per toy; a guide.

Found while wiring Albedo: its sea rolls down SEA_WIND (0.94, 0.34), but its rain falls down BAY.direction (-0.8, -0.6), nearly the other way. The shared sea cannot turn, so SEA_WIND is the one wind for every toy that has that sea.

## Steps
- [x] One state: `shared/conditions.ts`, with tests
- [x] The cloud deck takes the wind, on both backends; Volcano keeps the deck's own drift
- [x] Albedo and its FX lab scene run on it. Its rain and clouds now go the way its sea rolls
- [x] Guide: `docs/guides/weather.md`
- [ ] Tom's look at Albedo
- [x] Flare stack: sea, rain, flames, smoke and clouds on one wind; gusts on one clock
- [ ] Tom's look at Flare stack
- [x] Tarp wrap: tarps, rain and clouds on one wind and one swell; fog stills the clouds too
- [ ] Tom's look at Tarp wrap
- [x] Volcano: a Weather slider in place of Wind; ash, clouds, haze and rain on one wind. Its clouds drifted against the ash before
- [ ] Tom's look at Volcano
- [ ] Volcano: time of day, on the Shader bench session's sky system
- [ ] The time of day in the state

