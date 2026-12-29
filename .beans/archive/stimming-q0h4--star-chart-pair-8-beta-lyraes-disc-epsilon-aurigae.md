---
# stimming-q0h4
title: 'Star Chart: pair 8, Beta Lyrae''s disc; Epsilon Aurigae''s disc'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-07T06:09:31Z
updated_at: 2026-12-14T20:11:18Z
parent: stimming-e35i
---


Pair 8 of the two-by-two fix order in stimming-4vft (Tom, 2026-12-06: 'Yes, pair 8').

Fix #12: Beta Lyrae's disc reads small and sits on the donor like a little spiral galaxy. The real disc is thick, larger than the donor, and hides the gainer. Make it larger, thicker and edge-brightened, beside the donor.
Fix #13: Epsilon Aurigae's disc reads small and faint at the full view; the true disc (3.8 AU) is about three times the star's width. Scale it up or pull the full view in.

- [x] Beta Lyrae: larger, thicker, edge-bright disc
- [x] Epsilon Aurigae: the disc reads at the full view
- [x] Tom judges both live
- [x] Commit through tools/commit.sh

## Summary of Changes

- Beta Lyrae: `rd` 1.8 to 2.4, `th` 0.6 to 1.4, light 1 to 1.6; the arms weigh 0.8 + 0.4 (was 0.45 + 1.1); the rim 0.35 to 0.9; the inner heat 0.9 to 0.5, its arms 0.7 + 0.3.
- Epsilon Aurigae: the full view 3.6 to 2.6 times back; the supergiant's light on the dust 0.52/(0.28 + 0.42 r²) to 0.8/(0.28 + 0.25 r²); the ambient scatter 0.055 to 0.45.
- Tom, 2026-12-06: 'Good, commit pair 8'.
