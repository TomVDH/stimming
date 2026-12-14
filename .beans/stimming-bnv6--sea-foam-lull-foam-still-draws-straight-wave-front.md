---
# stimming-bnv6
title: 'Sea foam: Lull foam still draws straight wave fronts'
status: completed
type: bug
created_at: 2026-12-14T05:35:19Z
updated_at: 2026-12-14T05:35:19Z
---

Tom, 2026-12-14: 'its not working -- lull foam still does your straight line wave fronts..'.

## Summary of Changes

v16 held the roller trail to where the FFT sea has foam, but along a breaking roller the sea has foam all the way, so the straight band stayed. The rollers now draw no trail at all (spill y is unused on the surface). The Field's laid foam, which the straight roller crests lay, now also multiplies by onSim. Lull foam is left with the FFT's own foam: the fold's soft wash, the foam memory and code-red spume, all on the simulated sea. Sea v19.
