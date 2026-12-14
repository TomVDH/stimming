---
# stimming-78kv
title: 'Shared ocean surface: roller fronts get lulls, no repeating gaps'
status: completed
type: bug
created_at: 2026-12-14T02:30:51Z
updated_at: 2026-12-14T02:30:51Z
---

Tom: 'we still have wave period tiling... we need lulls in between'. The roller height along each crest was a sine, so gaps came back at even spacing.

## Summary of Changes

rollerAlong is value noise along the crest and down the wind, drifting at the group speed, 0.12 to 1 (0.08 in code red). The shader and the TypeScript maths share the hash. Tests cover the lulls; parity uses the new formula.
