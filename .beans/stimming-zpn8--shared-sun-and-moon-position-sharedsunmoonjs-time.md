---
# stimming-zpn8
title: 'Shared: sun and moon position, shared/sunmoon.js (time of day test bed, step 1)'
status: in-progress
type: task
created_at: 2026-11-30T07:20:12Z
updated_at: 2026-11-30T07:20:12Z
---

Tom, 2026-11-30: "make this one the test bed where we finally clean up our time of day module across apps -- we are going for a full Rayleigh scattering atmosphere, sun moon position (moon also has its periods)"; "Yes, start it". Tarp wrap (stimming-w7to) is the test bed. Earlier module: shared/daytime.js (stimming-5dol, docs/plans/daytime.md).

New files only; no existing toy changes its frame.

- [x] 1 shared/sunmoon.js: sun and moon place from a date and a place on Earth; moon phase, lit share, distance, tilt; risings and settings
- [x] 1 tests/sunmoon.test.mjs: 11 tests against Meeus examples 25.a, 47.a, 48.a, known new and full moons, Vancouver day lengths
- [ ] 2 shared atmosphere on shared/air.js: Rayleigh, Mie and ozone sky, lit by the sun and by the moon at its phase, with twilight and a city-glow term
- [ ] 3 Tarp wrap adopts both: Dev rows for date, hour and clear sky; sun and moon discs; key light from the module
- [ ] 4 daytime.js v2 over both; other toys move one at a time, each in its own chat
- [ ] Tom's look at each step

Note: npm run check has failures in files this bean does not touch (shared/environment.js, fakecash, railgun); shared/sunmoon.js has none.
