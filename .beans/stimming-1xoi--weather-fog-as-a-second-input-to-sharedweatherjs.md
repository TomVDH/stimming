---
# stimming-1xoi
title: 'Weather: fog as a second input to shared/weather.js'
status: completed
type: task
priority: normal
created_at: 2026-12-07T03:34:12Z
updated_at: 2026-12-07T04:09:25Z
parent: stimming-3s8z
---

Tom, 2026-12-06: 'we need to include fog as an ability within that weather module'. Also: look at Albedo, Flare stack, Tarp wrap and their weather.

Found:
- Albedo is the only toy on weather(k): it takes haze and clouds; its city fog is its own.
- Flare stack has its own Weather slider (sea.ts: setWeather, windSpeed, codeRed), not weather.js.
- Tarp wrap has its own precip pick, haze rows and FogExp2; not weather.js.
- weather.js 'fog' today is mist on a glass pane (wetglass), not fog in the air.
- sky.js skHaze(cam, P, density, height) is already height fog in GLSL.

Plan:
- [x] weather(k, { fog }): fog 0 to 1, apart from the storm axis. New values: fogD (density per metre), fogH (layer height, m), vis (metres). Fog stills the air: wind, chop and swell drop; haze rises; the sun softens (sunK). The pane mist stays 'fog' for now.
- [x] tests/weather.test.mjs: fog 0 gives today's values exactly
- [x] FX lab: a Fog knob on a card that draws skHaze with fogD and fogH (the Weather card: Storm, Fog, Hour, Look)
- [x] Albedo takes fog first (Tom: 'A Fog slider on the bar'; then 'Keep it in Settings')
- [x] Flare stack takes fog through weather(k, { fog }): a Fog slider in Settings (Tom: 'Yes, Flare stack')
- [x] Tarp wrap takes fog through weather(k, { fog }): a Fog slider in Settings, to 60 m of sight (Tom: 'Yes, Tarp wrap')

## Summary of Changes

shared/weather.js takes fog as a second input: fogD, fogH, vis and sunK, and it stills the air. Fog 0 gives the old values (tests/weather.test.mjs). FX lab has a Weather card. Albedo, Flare stack and Tarp wrap each have a Fog slider in Settings. Albedo and Flare stack go to 1 km of sight, and Tarp wrap to 60 m.
