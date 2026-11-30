---
# stimming-gew1
title: 'Beer pour: TypeScript port in beer/src, staged on beer/next.html'
status: in-progress
type: task
priority: normal
created_at: 2026-11-30T03:44:42Z
updated_at: 2026-11-30T03:45:20Z
---

Tom, 2026-11-29: port Beer pour to a TypeScript toy the way Soup cauldron went, so it runs on Windows and other platforms. Follows the refactor bean stimming-d4j8 (a task, so it cannot be the parent). Plan: docs/plans/beer-ts.md.

- [x] Read the standards, beer and cauldron docs
- [ ] Plan in docs/plans/beer-ts.md; Tom says yes (plan written, waits for Tom)
- [ ] beer/next.html (noindex) and beer/tsconfig.json; a stub main.ts builds
- [ ] Port the pure modules: util, vessel, model (test passes on both), catalogue, info, sound
- [ ] Port the shaders and scene modules; next.html matches index.html
- [ ] Split the glass wall trace into its own pass
- [ ] Split the beer ray march
- [ ] npm run check green; console clean
- [ ] Same look as index.html in the pane on WebGL2
- [ ] Tom checks on Windows
- [ ] Tom decides the swap
