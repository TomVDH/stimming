---
# stimming-zf66
title: 'Gas giant dive: give the opening storm planetary scale'
status: completed
type: task
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-20T11:59:23Z
updated_at: 2026-12-20T12:10:59Z
---

Tom picked Gas giant dive for a sense of overwhelming scale. First pass: the storm from orbit to cloud top.

- [x] Inspect the opening and approach
- [x] Shape the storm and the surrounding bands
- [x] Check the view, descent and build

## Summary of Changes

Reframed the orbital storm. Concentrated the map around its eye, raised the wall and rolled the bands into three arms. Added small billows at the approach. The orbital view runs live. The first stop below 42 km allocates the far cubes. Gave the four Dev buttons IDs so the bar loads.

Build and gasgiant/tsconfig.json passed. In-app checks: 1280 x 800, 375 x 812, 812 x 375, hold, release, drag, lean, four march programs and the bake boundary. No GL errors. Whole-site check: 112 of 113 passed; root errors in shared/megacity, seascape.js and three-post-tsl.js. The shared main checkout diverged from origin/main before work. Local commit only.

NEXT: Tom judges the storm from 260 km through entry at /gasgiant/?dev.
