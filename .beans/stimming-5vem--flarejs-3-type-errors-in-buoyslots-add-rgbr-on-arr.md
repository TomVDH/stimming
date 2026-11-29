---
# stimming-5vem
title: 'flare.js: 3 type errors in buoySlots add() (rgb.r on ArrayLike)'
status: todo
type: bug
created_at: 2026-11-29T17:22:57Z
updated_at: 2026-11-29T17:22:57Z
---

npm run check fails on shared/flare.js:188 since 48b2b9ea (2026-11-22). The JSDoc union ArrayLike<number> | {r,g,b} has no .r on the array branch. A shared/ change: needs Tom's yes. Fix idea: narrow with 'r' in rgb, or a JSDoc cast. No runtime change.
