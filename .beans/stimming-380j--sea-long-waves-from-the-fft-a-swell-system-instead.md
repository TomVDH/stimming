---
# stimming-380j
title: 'Sea: long waves from the FFT (a swell system) instead of the four rollers, as a card switch'
status: in-progress
type: feature
created_at: 2026-12-14T08:57:29Z
updated_at: 2026-12-14T08:57:29Z
---

Tom, 2026-12-14: 'Give it a try for full fidelity'. Step 1 of the Storm Passage gap list: the long waves come from the spectrum, not from four sine rollers with noise lulls.

- [x] seaState: swell option (a fourth wave system carries the rollers' height; hero 0, fft 1)
- [x] Surface: cubic B-spline read of the long cascade; rollers skipped at hero 0; roller foam off
- [x] Waterscape: set({ swell }); SEA_VERSION 28
- [x] Ocean card: Long waves row
- [x] Checks: tsc, tests, pane
- [ ] Tom judges
