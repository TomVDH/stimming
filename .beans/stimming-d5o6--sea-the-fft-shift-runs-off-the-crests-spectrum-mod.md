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
- [ ] Rollers mode and the toys keep the old sign; Tom decides
- [ ] Tom judges
