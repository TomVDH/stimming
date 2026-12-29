---
# stimming-bsdj
title: Albedo takes the lab scene's sky, clouds, surfaces and airplane
status: in-progress
type: task
tags:
    - toy:albedo
created_at: 2026-12-20T21:07:52Z
updated_at: 2026-12-20T21:07:52Z
parent: stimming-rdgr
---

Tom, 2026-12-20: "All of the improvements that we've brought into the albedo scene on the card lab need to make their way to the toy as well".

The toy stays three.js 0.170 on WebGL2. Each lab part gets a WebGL half in shared/.

- [x] Sky: fitted air, every bounce, haze and smoke (shared/atmosphere-gl.ts)
- [x] Linear light and the lab's film curve in every Albedo shader; levels as the lab's
- [x] Clouds: sun at each height, high sheet, air by channel, soft edges, cloud in the mirror and the fill light (shared/clouddeck.ts)
- [x] Moon with its phase and halo
- [x] City: glass that mirrors the cloudy sky, haze by channel
- [x] Surfaces: concrete, pavers, painted metal, steel
- [x] Airplane
- [x] Tower shadows in the haze
- [x] Settings: smoke, high cloud, June sun, airplane
- [x] docs/toys/albedo.md, docs/plans/clouddeck.md, shared/AGENTS.md
- [x] One sun for Quay and Skyline (Tom, 2026-12-20: "Key and Skyline have different lighting or time of day setups almost")
- [ ] Tom's look

## Notes

- Checks: the toy, `shared` and `fxlab/scenes` pass tsc. Tests: 3 fail, all outside this bean (glow.neon wiring, gobo leaf count, query-flags line endings), as on main.
- Seen in the pane: 17:10, a June gold sunset, 23:30, Skyline at dusk, the terrace's surfaces, the haze pass on High. Not seen moving: the pane slept while its window was shut, so the airplane's flight and the rain's level need Tom's look.
- The lab scene now takes its airframe from `shared/airframe.ts`; tsc passes, not run in the pane since.
