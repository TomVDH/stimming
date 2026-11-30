---
# stimming-z71j
title: 'Menu: match Dial Re-roll to Signal'
status: in-progress
type: task
priority: normal
created_at: 2026-11-28T20:18:25Z
updated_at: 2026-11-28T20:30:19Z
---

Restyle only the main Signal Dial Re-roll button to match the Signal menu reference.

- [x] Match the Signal Re-roll appearance and entrance
- [x] Confirm Re-roll behavior stays unchanged
- [ ] Check responsive styles in the in-app browser at 1280 px, 375 × 812 and 812 × 375
- [x] Run available code and design checks

## QA

- Build, menu syntax and scoped Re-roll checks pass.
- `npm run check` stops on three existing errors at `shared/flare.js:188`.
- Detector findings are outside this edit.
- Responsive browser review remains.
