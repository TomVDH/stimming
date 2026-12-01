---
# stimming-3bfa
title: 'Menu: migrate live UI to TypeScript and centralize frame rate'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-01T18:45:41Z
updated_at: 2026-12-01T18:55:57Z
---

Approved stage 2. Live menu TypeScript port and shared 30fps UI value. Based on feature/stimming-7myo, which fixes the logo to one slower wave.

- [x] Port six live menu modules with strict types; preserve runtime JS URLs.
- [x] Wire build, dev watcher, type check and Pages source exclusion.
- [x] Centralize UI_FPS=30 for menu and shell chrome; preserve toy simulation rates.
- [x] Inventory shell complexity in docs/plans/shell-typescript.md; defer shell port.
- [x] Build and 10 focused tests pass. Strict menu and 16 toy projects pass.
- [x] Confirm review URL returns HTTP 200.
- [ ] Frame check in the in-app pane: single slower logo wave, Back, dial/All/Lab, shell UI motion and reduced motion.

Full check retains the pre-existing shared/wayback.js:40 Event/MouseEvent error. No browser tool available; no rendered validation claimed. No dependency additions. CSS frame sampling falls back to native timing on browsers without linear() support. Icon implementations remain behind a declaration boundary. WebGL target/program types use existing helper return types; DOM assertions identify known markup. Shell migration stops at inventory; FPS connections are the only shell behavior change.
