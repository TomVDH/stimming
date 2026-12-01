---
# stimming-i8bt
title: 'Dijkstra: port to TypeScript'
status: in-progress
type: task
priority: normal
created_at: 2026-12-01T05:30:48Z
updated_at: 2026-12-01T05:30:55Z
parent: stimming-3s8z
---

Port dijkstra/main.js to strict TypeScript without changing behaviour.

- [ ] Move the toy module to src/main.ts and load dist/main.js
- [ ] Add the toy tsconfig and fix strict errors with types only
- [ ] Run npm run build, then npm run check
- [ ] Delete main.js and remove dijkstra from the root include
- [ ] Update the toy doc and ports.md
- [ ] Frame check in the in-app pane
