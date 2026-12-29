---
# stimming-zhxu
title: 'Planetarium: every visit starts at real time, with no filter and no camera'
status: completed
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T07:53:08Z
updated_at: 2026-12-14T20:10:39Z
parent: stimming-f492
---


Tom, 2026-12-07 (00:46): 'WE START WITH NO FILTER NO PROBE FILTER AND NO ROTATION SPEED -- WE START AT REAL TIME'.

- [x] The Turn speed starts at real time (RATE0) and is not read from or saved to storage
- [x] Filter and Camera start off: their rows are persist false (751363ab); checked on a fresh load
- [x] First light still uses its probe and band in the glide in, then hands back to off
- [x] Toy doc's Turn line and storage table; the plan's Turn row

## Summary of Changes

turn.ts: RATE0 is real. state.ts no longer reads the stored rate (an uncommitted edit from 00:22, finished here). bar.ts no longer saves it. A fresh load showed rate real, the Turn word Real time, and no camera or filter look.
