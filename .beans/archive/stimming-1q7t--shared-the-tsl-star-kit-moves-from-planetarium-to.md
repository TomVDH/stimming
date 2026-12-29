---
# stimming-1q7t
title: 'Shared: the TSL star kit moves from Planetarium to shared/star'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-13T11:41:39Z
updated_at: 2026-12-14T20:13:16Z
parent: stimming-d3t9
---


Tom said yes (2026-12-13): Planetarium's TSL star code moves to shared/star so Star Chart's WebGPU renderer uses the same copy.

- [x] shared/star: light, noise, tone, planck, rim
- [x] Planetarium imports them; its frame stays the same
- [x] Build wiring, gitignore, tsconfig, shared/AGENTS.md row
- [x] build, check, frame check

## Summary of Changes

- shared/star holds light.ts (from planetarium/src/world/stars.ts), noise, tone, planck and rim (moved from planetarium/src/world/star).
- Planetarium's stars.ts re-exports the light functions; surface.ts and sun.ts import the kit.
- build.mjs, .gitignore, both tsconfigs and shared/AGENTS.md list the kit.
- Checks: build OK, tsc shared and planetarium 0 errors, 10 of 10 star tests, Planetarium loads all five modules with no console errors.
