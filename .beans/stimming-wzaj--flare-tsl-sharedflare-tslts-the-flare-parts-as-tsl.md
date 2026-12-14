---
# stimming-wzaj
title: 'Flare (TSL): shared/flare-tsl.ts, the FLARE parts as TSL'
status: completed
type: task
created_at: 2026-12-14T09:02:12Z
updated_at: 2026-12-14T09:02:12Z
---

Tom, 2026-12-14: 'Yes split them up -- keep it efficient'.

shared/flare-tsl.ts: makeFlare(TSL) gives FLARE's parts word for word (offset, veil, streak, ghost, ghosts, warm, screen, flare, orb, line, buoy) for WebGPURenderer. Star Chart's TSL path draws its lens flare with it.

- [x] shared/flare-tsl.ts, built to .js
- [x] Star Chart TSL lens flare
- [x] test; shared/AGENTS.md row

## Summary of Changes

shared/flare-tsl.ts gives FLARE's parts as TSL; the build writes flare-tsl.js. Star Chart's TSL final pass draws each saturated core's flare and the far star's orb, streak and ghosts with it. tests/flare-tsl.test.mjs checks the constants against flare.js.
