---
# stimming-z71j
title: 'Menu: match Dial Re-roll to Signal'
status: completed
type: task
priority: normal
created_at: 2026-11-28T20:18:25Z
updated_at: 2026-12-09T07:55:15Z
---

Restyle only the main Signal Dial Re-roll button to match the Signal menu reference.

- [x] Match the Signal Re-roll appearance and entrance
- [x] Confirm Re-roll behavior stays unchanged
- [x] Check responsive styles in the in-app browser at 1280 px, 375 × 812 and 812 × 375 (2026-12-09: Re-roll visible at all three, no sideways overflow)
- [x] Run available code and design checks

## QA

- Build, menu syntax and scoped Re-roll checks pass.
- `npm run check` stops on three existing errors at `shared/flare.js:188`.
- Detector findings are outside this edit.
- Responsive browser review remains.

## Summary of Changes

Closed after inline QA: the Re-roll button renders at 1280x800, 375x812 and 812x375 with no horizontal overflow. The old shared/flare.js type-error note is stale; npm run check now passes 98 projects, 0 errors.
