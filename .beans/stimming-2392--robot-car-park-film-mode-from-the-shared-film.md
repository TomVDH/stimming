---
# stimming-2392
title: 'Robot car park: Film mode from the shared Film'
status: completed
type: task
priority: normal
tags:
    - toy:carpark
created_at: 2026-12-23T11:55:05Z
updated_at: 2026-12-23T20:20:57Z
parent: stimming-i9j0
---

Tom, 2026-12-23: "lets bring film mode and GI on here as well (shared fx)"

- [x] `shared/film-gl.ts` with a Look setting, its Dev rows and a presets entry; the intro plays in Film
- [x] The idle loop still stops; no per-frame work at rest

## Summary of Changes

`carpark/src/film.ts` runs the shared Film over the finished frame: a Look setting (Lively is the default), the Lens and Film Dev rows, and an entry in `shared/fx-presets.js`. The intro always plays in Film. At rest Film draws three more frames, then the loop stops. A turn does not blur yet: the shared camera blur has a fault (`stimming-shl1`).
