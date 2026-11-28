---
# stimming-gdko
title: 'Menu: remove Dial Play colour underline'
status: in-progress
type: task
priority: normal
created_at: 2026-11-28T20:43:15Z
updated_at: 2026-11-28T20:44:46Z
---

Remove only the toy-colour underline from the main Signal Dial Play button.

- [x] Remove the Play colour underline
- [x] Confirm Play behavior and other states stay unchanged
- [x] Run available code and design checks
- [ ] Check responsive styles in the in-app browser at 1280 px, 375 × 812 and 812 × 375

## QA

- Build, menu syntax and scoped Play-style checks pass.
- Full type checking remains blocked by existing errors at `shared/flare.js:188`.
- Detector findings are outside this edit.
- Responsive browser review remains.
