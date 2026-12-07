---
# stimming-1xoi
title: 'Weather: fog as a second input to shared/weather.js'
status: in-progress
type: task
priority: normal
created_at: 2026-12-07T03:34:12Z
updated_at: 2026-12-07T03:52:28Z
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
- [x] Albedo takes fog first (Tom: 'A Fog slider on the bar'; in Settings for now: the bar holds one main slider)
- [ ] Flare stack, then Tarp wrap, move to weather.js: one toy at a time, each after Tom's yes
