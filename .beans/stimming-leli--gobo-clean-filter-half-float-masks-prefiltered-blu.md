---
# stimming-leli
title: 'Gobo: clean filter, half-float masks, prefiltered blur'
status: in-progress
type: task
created_at: 2026-12-07T00:29:53Z
updated_at: 2026-12-07T00:29:53Z
parent: stimming-3s8z
---

Tom, 2026-12-06: clean up the gobo masks, better blur and denoising on the shadows; a high-fi dive on the card; it goes to the toy and to other toys later.

- [x] shared/gobo.js: render({ filter: 'clean' }): RGBA16F masks, mips on far masks, each blur tap reads a mip as wide as the tap gap
- [x] 'v1' stays the default: Leaf shadows hashes bcf00d30, a7bcbd58, 33181ead unchanged
- [x] FX lab Gobo card: draws clean; Compare, Original filter shows v1 on the left; card grain 0.004
- [ ] Tom judges the card
- [ ] Leaf shadows takes 'clean' (after Tom's yes)
