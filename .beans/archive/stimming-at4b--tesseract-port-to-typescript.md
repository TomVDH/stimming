---
# stimming-at4b
title: 'Tesseract: port to TypeScript'
status: completed
type: task
priority: normal
tags:
    - toy:tesseract
created_at: 2026-12-02T06:36:03Z
updated_at: 2026-12-14T20:06:32Z
parent: stimming-3s8z
---


Mechanically port both inline modules in order to strict TypeScript without visual, audio or interaction changes.

- [x] Move both inline modules to src/main.ts and load dist/main.js
- [x] Copy fakecash/tsconfig.json verbatim
- [x] Resolve strict errors without behaviour changes
- [x] Build and type-check every project
- [x] Commit the isolated port
- [ ] Frame check in the in-app pane

Strict TypeScript passes. No Tesseract toy doc exists. No shared modules or runtime assets changed.

## Summary of Changes

Closed in the 2026-12-05 bean audit: tesseract/src is on main. The frame check moved to stimming-wvhi.
