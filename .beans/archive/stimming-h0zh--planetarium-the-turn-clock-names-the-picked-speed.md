---
# stimming-h0zh
title: 'Planetarium: the turn clock names the picked speed and holds it'
status: completed
type: bug
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T07:43:08Z
updated_at: 2026-12-14T20:07:24Z
parent: stimming-f492
---


Tom, 2026-12-07: 'Yes, fix the clock', then 'Try again'. On a Turn press the clock showed the new speed, then dropped to the eased rate and climbed. It now names the picked speed at once and holds it; the globe eases into it.

- [x] clockState gives speed(days(), state.rate)
- [x] H.rate shows clockState() as it is
- [x] Checked in an own tab: x25, x100, real time each show one steady value
- [x] Doc turn line and the main.ts row
- [x] Commit and push

## Summary of Changes

clockState in main.ts gives the picked speed, speed(days(), state.rate), not the eased rate. The tick and the press show the same value, so the clock no longer jumps back and climbs. Doc: the turn line and the main.ts row (342).
