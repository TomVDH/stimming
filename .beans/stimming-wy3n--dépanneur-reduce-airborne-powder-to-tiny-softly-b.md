---
# stimming-wy3n
title: 'Dépanneur: reduce airborne powder to tiny softly blended grains'
status: completed
type: bug
priority: normal
tags:
    - toy:depanneur
created_at: 2026-12-22T20:57:22Z
updated_at: 2026-12-22T21:01:54Z
parent: stimming-sayr
---

Tom sees oversized blobs in the last roof gust pass.

- [x] Shrink the flying grains and blend their light into the scene
- [x] Check Film up close and wide on both renderers and update PR #217

## Summary of Changes

Capped flying powder at 0.56 to 0.84 px radius, softened its coverage and rolled off the highlights. Checked strong gusts in Film on WebGPU and WebGL2, wide and close, desktop and both phone sizes. Scoped TypeScript and 36 snow tests pass.

NEXT: Tom judges the fine powder on the roofs in Crossing.
