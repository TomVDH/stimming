---
# stimming-jhy7
title: 'Star Chart: the load runs through toyLoad(); the intro lifts on a drawn picture'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-15T01:33:14Z
updated_at: 2026-12-15T02:39:27Z
---

Tom, 2026-12-14: picked Star Chart as the first toy for toyLoad() (stimming-ptuz; audit: docs/plans/preload-audit.md, rank 1).

- [x] One toyLoad() call replaces playIntro, pageReady(15000) and buildSteps
- [x] TSL path: ready() comes after the background shader builds end and a frame draws
- [x] TSL path names its own three steps; ?legacy keeps its six
- [x] A failed boot lifts the intro at once on the fail line
- [x] Type check and build
- [x] Tom checks the load in the browser (Tom, 2026-12-14: 'Looks right')

## Notes

- Pane check, TSL path: libs 0.1 s, build 0.4 s, first frame 1.9 s, no fail line, clean console.
- `?legacy` is not checked: the pane ran no frames, so its load stalled; the stall then showed the fail line at 15 s as built.
- On a stall the fail line reads 'cannot run in this browser' until a late picture takes it away.
- A forced boot failure is not checked on this toy.

## Summary of Changes

Star Chart's load runs through toyLoad(): one call for the intro, the steps, ready and failure. The intro lifts on a drawn picture. Not checked: ?legacy, and a forced boot failure.
