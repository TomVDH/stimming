---
# stimming-6ry1
title: 'Annex: the live menu icon replaces the flat emblem'
status: completed
type: task
priority: normal
created_at: 2026-12-01T04:28:05Z
updated_at: 2026-12-01T04:28:05Z
---

Tom, 2026-11-30: after the transition, the logo flashes and goes to its spot; then the full interactive menu icon stands there instead of the monochrome one.

- [x] Icon loads while the crush runs; swaps in 0.8 s after the title lands
- [x] Reduced motion: shown at once, no pointer motion
- [x] Icon frames pass the annex's hold while pointed at, and 2 s after
- [x] Toys with no icon module keep the flat emblem
- [ ] Motion under the pointer not judged: the pane was hidden

## Summary of Changes

shared/annex.js prepIcon, showIcon, hold pass; shared/annex.css .ax-live.
