---
# stimming-q8xn
title: 'Canal at dusk: port to TypeScript'
status: in-progress
type: task
priority: normal
tags:
    - toy:canal
created_at: 2026-12-13T21:39:07Z
updated_at: 2026-12-13T21:58:16Z
---

Move the inline module of canal/index.html to canal/src/main.ts word for word. Page loads ./dist/main.js. No logic or visual change.

- [x] Move inline module to canal/src/main.ts; page loads ./dist/main.js
- [x] Add canal/tsconfig.json (copy of fakecash)
- [x] Fix strict errors with types (no any): 822 to 0; about 27 as, about 26 !
- [x] Stripped JS equals the old inline script (3488 lines; (x) => and x => count as equal)
- [ ] npm run build and npm run check: 0 errors
- [x] Console clean on load (headless Edge, D3D11: old and new pages log the same, no errors)
- [ ] Frame check in the in-app pane
- [x] ports.md: canal has no row (lab toy), no change
