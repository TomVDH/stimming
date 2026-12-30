---
# stimming-qugs
title: 'Car wash: cloth strips wipe uneven lanes through the foam, over a few seconds'
status: completed
type: task
priority: normal
tags:
    - visible
    - toy:carwash
created_at: 2026-12-24T19:35:03Z
updated_at: 2026-12-24T19:35:56Z
parent: stimming-pgku
---

Tom, 2026-12-24: keep, cloth strips.

**Saw:** At 60 fps the cloth strips cleared the full foam in about one second, into ruler-straight lanes with straight white stripes between them. No cloth read on the glass.

**Change:** In `SIM_FS` (`carwash/src/glass/shader.ts`) each strip has its own sway and snakes down the glass, and the wipe rate is 1.6, was 3.0. The foam thins over a few swings into wavy, uneven lanes.

The ribbed brown columns behind the lanes are the wrap brushes; they stay with `stimming-lh88`.

- [x] Tom picks it
- [x] The change, alone
- [x] A look in motion; Tom's verdict: keep (2026-12-24)
- [x] Toy doc: no line changes

## Summary of Changes

Each strip sways and snakes in `SIM_FS`; the wipe rate is 1.6. Tom kept it on 2026-12-24.
