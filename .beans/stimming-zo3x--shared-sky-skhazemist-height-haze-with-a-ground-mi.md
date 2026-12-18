---
# stimming-zo3x
title: 'Shared sky: skHazeMist, height haze with a ground mist layer'
status: in-progress
type: task
priority: normal
created_at: 2026-12-14T00:34:41Z
updated_at: 2026-12-18T07:42:01Z
parent: stimming-vqjw
---


Tom, 2026-12-13: 'bring it in shared fx and fix it'. Add skHazeMist(cam, P, density, height, mist, mistH) to shared/sky.js: the skHaze integral plus a thin low layer, so tower bases and shorelines fade into the haze gradually. skHaze stays as is; no caller changes. First user: Fireworks' city.

- [x] Add skHazeMist to SKY, documented in the header
- [x] Fireworks uses skHazeMist in place of its own k2hazeAmount copy (the bay keeps mist 0, the same maths as before; the city 0.0006 per metre, 28 m)
- [x] Check in headless Edge
- [ ] FX lab: add the mist rows to the sky card or note why not
