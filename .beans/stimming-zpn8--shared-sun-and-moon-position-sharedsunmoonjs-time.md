---
# stimming-zpn8
title: 'Shared: sun and moon position, shared/sunmoon.js (time of day test bed, step 1)'
status: todo
type: task
priority: normal
created_at: 2026-11-30T07:20:12Z
updated_at: 2026-12-18T07:41:58Z
parent: stimming-vqjw
---


Tom, 2026-11-30: "make this one the test bed where we finally clean up our time of day module across apps -- we are going for a full Rayleigh scattering atmosphere, sun moon position (moon also has its periods)"; "Yes, start it". Tarp wrap (stimming-w7to) is the test bed. Earlier module: shared/daytime.js (stimming-5dol, docs/plans/daytime.md).

New files only; no existing toy changes its frame.

- [x] 1 shared/sunmoon.js: sun and moon place from a date and a place on Earth; moon phase, lit share, distance, tilt; risings and settings
- [x] 1 tests/sunmoon.test.mjs: 11 tests against Meeus examples 25.a, 47.a, 48.a, known new and full moons, Vancouver day lengths
- [x] 2 shared/atmosphere.js on shared/air.js: atSky (sun and moon), atSun, atMoon (phase and tilt from the real directions), atCity; on the CPU skyLight, moonBright, atmosphereAt (key lights, ambient, zenith, a suggested exposure)
- [x] 2 tests/atmosphere.test.mjs: 7 tests; the GLSL compiles in WebGL2 and matches the CPU sky within 3 % at four test points
- [x] 3 Tarp wrap adopts both: Dev rows Hour, Day of the year, Clear sky, City glow; the clear sky baked from atSky; sun and moon discs; key light, fill light, fog and lamp level from atmosphereAt
- [ ] 3 open: the far city (city.js, another session) takes only the fill light; twilight reads milky; no stars yet; no real-clock mode
- [ ] 4 daytime.js v2 over both; other toys move one at a time, each in its own chat
- [ ] Tom's look at each step

Note: npm run check has failures in files this bean does not touch (shared/environment.js, fakecash, railgun); shared/sunmoon.js has none.

- [x] Twilight: atmosphere.js gains atOne and atSecond (a second bounce by a short cut); the fill light is weighted to the upper sky; Tarp wrap's exposure gives a sun-down sky its own dim target (Tom, 2026-11-30: "Fix twilight")
- [x] Windows: Tarp wrap prunes each program, bakes the sky in four small draws, and loads in named steps (Tom: "ensure we do stepped and split shader and modules so this works on windows"); not yet run on Windows

Parked 2026-12-06, docs/plans/equalize.md
