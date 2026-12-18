---
# stimming-vqjw
title: 'Environment system: time, sky, clouds, precipitation and weather in step'
status: todo
type: epic
created_at: 2026-12-18T07:41:57Z
updated_at: 2026-12-18T07:41:57Z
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
