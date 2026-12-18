---
# stimming-4jra
title: 'Shared: weather.js and daytime.js drive every environment module, no new module'
status: draft
type: feature
priority: normal
created_at: 2026-12-18T07:41:57Z
updated_at: 2026-12-18T07:47:27Z
parent: stimming-vqjw
---

Needs Tom's yes: a change in shared/. Draft until then.

Rescoped 2026-12-17 (Tom: "was there already enough preexisting context ... weather drives wind, wind drives the ocean"). No new driver. The pieces exist:
- weather.js is the driver: one storm value k, plus fog, gives wind, swell, chop, sets, rings, haze, fogD/fogH, rain, air, clouds, vis, sunK.
- environment.js is the runner: env.weather(k) writes those values into its state.
- clouddeck.ts takes weather(k).clouds; ocean-sky.ts takes fogD/fogH.
- Memory (Waterscape): wind goes into weather.js, not into sliders.

Gaps to close, each in its own module:
- [ ] Tom's yes
- [ ] precipfield.js (Sonder, Whiteout, Flare stack, Albedo, Tarp wrap) takes its kind and count from weather(): today Sonder passes weather().air for rain and a separate snow slider
- Later, not for Sonder (Tom, 2026-12-17): ocean-recipe.ts seaState() reads weather() values
- [ ] daytime.js and weather.js meet: sunK and clouds dim the key light and lamps; one call order documented
- [ ] Pick the time path, daytime.js or sunmoon.js + atmosphere.js (stimming-uo2p)
- [ ] Dev links: stimming-49gz
- [ ] Test: one k and one hour give the same values in every module
