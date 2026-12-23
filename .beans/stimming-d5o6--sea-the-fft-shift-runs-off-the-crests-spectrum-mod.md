---
# stimming-d5o6
title: 'Sea: the FFT shift runs off the crests; Spectrum mode turns it'
status: in-progress
type: bug
created_at: 2026-12-14T09:58:00Z
updated_at: 2026-12-14T09:58:00Z
parent: stimming-380j
---

Found in step 4 (foam). The transform's shift is D = -i k/|k| h, added with a positive gain. Its divergence is |k| h: positive on crests. So crests stretch, troughs pinch, and the fold (foam, spray) sits in the troughs. Seen in the pane: fold map by finite differences, crests J > 1, troughs J < 1.

- [x] Waterscape: Spectrum mode passes a negative chop gain (surface, foam memory, spray cells); SEA_VERSION 31
- [x] Checks: tsc, tests, pane
- [x] v33 reverted the turn with v28 to v32
- [x] Tom decides (2026-12-23, on a live before and after): turn it, on the ocean card first
- [x] Waterscape: option `pinch` turns the gain (surface, foam memory, spray cells); the card passes it; SEA_VERSION 34
- [x] The spray's squeeze keeps its sign: it already read the shift as turned
- [ ] Tom judges the card
- [ ] Wind farm, Flare stack, Albedo: show Tom each toy before it takes `pinch`
