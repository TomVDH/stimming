---
# stimming-rxbp
title: 'FX lab: the flash guard module, its audit row and a demo card'
status: completed
type: task
priority: normal
created_at: 2026-11-30T19:08:24Z
updated_at: 2026-11-30T19:16:15Z
---

Tom (2026-11-30, pasted brief): bring the shared flash guard onto the FX bench like the other shared modules. Follows stimming-8aw6 (beans cannot parent a task under a bug).

- [x] stackaudit counts FLASHGUARD, fgSafe and flashguard-three imports
- [x] fxlab/data.json rebuilt
- [x] One module entry with a NaN and Inf demo frame, guard on or off
- [x] shared/AGENTS.md row says the card exists
- [x] Check fxlab at 1920x1080 and 375x812, no console errors
- [x] Tom sees the card before the commit

## Summary of Changes

FX lab has a Flash guard card on the bench: broken NaN and Inf pixels on the post test card, through a lab blur, guard on or off. tools/stackaudit.mjs reads each toy's route (flashguard-three, FLASHGUARD, bloomChain), own copies, and toys with a bloom and no guard. fxlab/data.json and docs/inventory-stack.json are rebuilt. shared/AGENTS.md and fxlab/AGENTS.md name the card. On a Mac only Inf shows the blot; NaN shows on Windows. Five toys with a bloom and no guard go to stimming-3s8z triage.
