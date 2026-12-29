---
# stimming-lt1o
title: 'Morpher: the shape drifts slowly round the OKLCH hue wheel'
status: completed
type: feature
priority: normal
tags:
    - toy:morpher
created_at: 2026-12-01T05:47:24Z
updated_at: 2026-12-14T20:07:33Z
---


Tom, 2026-11-30: the blob changes and slowly fades through OKLCH colour.

- [x] The shape's two colours turn one full hue circle every 60 s; small blobs keep their candy colours
- [x] A fixed, settled shape draws one frame every 100 ms for the drift
- [x] Reduced motion holds each shape's own colour
- [x] Checked: fixed Flower went green to blue; no console errors
- [ ] Tom judges the speed and the range

## Summary of Changes

morpher/index.html: hue turn on upload, drift timer.
