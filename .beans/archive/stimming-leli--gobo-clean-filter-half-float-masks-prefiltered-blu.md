---
# stimming-leli
title: 'Gobo: clean filter, half-float masks, prefiltered blur'
status: completed
type: task
priority: normal
created_at: 2026-12-07T00:29:53Z
updated_at: 2026-12-07T00:31:24Z
parent: stimming-3s8z
---

Tom, 2026-12-06: clean up the gobo masks, better blur and denoising on the shadows; a high-fi dive on the card; it goes to the toy and to other toys later.

- [x] shared/gobo.js: render({ filter: 'clean' }): RGBA16F masks, mips on far masks, each blur tap reads a mip as wide as the tap gap
- [x] 'v1' stays the default: Leaf shadows hashes bcf00d30, a7bcbd58, 33181ead unchanged
- [x] FX lab Gobo card: draws clean; Compare, Original filter shows v1 on the left; card grain 0.004
- [x] Tom judges the card
- [x] Leaf shadows takes 'clean' (Tom: 'Yes, switch the toy')

## Summary of Changes

shared/gobo.js gains render({ filter: 'clean' }): RGBA16F masks, mips on far masks, blur taps read a mip as wide as the tap gap. 'v1' stays the default and is pixel-identical to the extraction. resize() no longer makes a set; render() makes each set on first use. The FX lab Gobo card draws clean; Compare, Original filter shows v1. Leaf shadows runs clean.
