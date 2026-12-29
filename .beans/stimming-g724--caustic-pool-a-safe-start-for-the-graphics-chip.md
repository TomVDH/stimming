---
# stimming-g724
title: 'Caustic pool: a safe start for the graphics chip'
status: completed
type: task
tags:
    - toy:pool
created_at: 2026-12-24T05:19:48Z
updated_at: 2026-12-24T05:19:48Z
parent: stimming-nrme
---

From the review `stimming-nrme`: start at 0.45 MP, grow after clean frames, no rebuild after a lost context.

- [x] The canvas starts at 0.45 MP and pixel ratio 1, also with Quality High
- [x] It grows to full size after 60 drawn frames, under the intro
- [x] Reduced motion draws the 60 frames too, then sleeps
- [x] A lost context stops the toy and shows a line. It never starts again by itself
- [x] An Intel graphics chip gets the full wave grid. Slow frames still make the grid coarser

## Summary of Changes

`pool/src/main.ts`: `warm` and `CLEAN_FRAMES` in `fit()` and `frame()`; the `webglcontextlost` listener calls `failed()`. The picture at full size is the same.
