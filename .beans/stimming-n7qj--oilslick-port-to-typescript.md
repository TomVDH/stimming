---
# stimming-n7qj
title: 'Oilslick: port to TypeScript'
status: in-progress
type: task
created_at: 2026-12-02T05:40:58Z
updated_at: 2026-12-02T05:40:58Z
parent: stimming-3s8z
---

Mechanically port the inline WebGL2 module to strict TypeScript without visual, audio or interaction changes.

- [x] Move the inline module to src/main.ts and load dist/main.js
- [x] Copy fakecash/tsconfig.json verbatim
- [x] Resolve strict errors without behaviour changes
- [x] Build and type-check every project
- [x] Commit the isolated port
- [ ] Frame check in the in-app pane

Strict TypeScript passes. No Oilslick toy doc exists. No shared modules or runtime assets changed.
