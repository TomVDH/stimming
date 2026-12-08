---
# stimming-8aw6
title: 'Flash guard: NaN and Inf in bloom flash the frame black'
status: in-progress
type: bug
priority: high
created_at: 2026-11-30T18:40:52Z
updated_at: 2026-12-05T20:15:00Z
parent: stimming-3s8z
---

Heavy toys flash black on the Windows office PC when many lights are on (Tom, 2026-11-30). Half-float overflow gives Inf; some drivers give NaN. ACES makes them black, and each blur spreads one pixel into a blot. Tom: fix every toy that lacks the guard.

- [x] shared/glow.js bloomChain: scrub the first down step
- [x] shared/flashguard.js: patch the three.js high pass
- [x] tests/flashguard.html proves both
- [x] Docs: shared/AGENTS.md, file headers
- [x] Car wash: scrub scene pass N
- [x] Railgun: import the guard
- [x] three.js toys with UnrealBloomPass: import the guard
- [x] Raw toys with their own blur: guard the bloom entry and light trails (21 toys)
- [ ] Tom checks Car wash and Railgun on Windows
