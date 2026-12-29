---
# stimming-2a8d
title: 'Contour map: relief and terrain for the Strangereal egg'
status: completed
type: task
priority: normal
tags:
    - toy:contour
created_at: 2026-12-13T22:53:36Z
updated_at: 2026-12-14T20:11:14Z
---

The egg's land shows lowlands, soft mountain belts and a shelf on the sheet and the globe. One fixed world relief from the mask feeds both.

- [x] World relief from the mask (contour/terrain.js eggRelief)
- [x] Sheet samples the relief and adds ridged detail
- [x] Globe reads the relief from the mask texture
- [x] Check sheet and globe in headless Edge
- [x] Tom's yes, then commit

## Summary of Changes

eggRelief (contour/terrain.js) builds a fixed relief from the mask: distance fields, lowland ramp, noise belts blurred soft, shelf and floor. fillStrange takes heights from it and adds ridged peaks inside the belts. The globe mask texture is RG16F (land, metres); eggFar reads G and adds crags. First pass was too sharp per Tom; belts are now blurred envelopes.
