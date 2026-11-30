---
# stimming-5vem
title: 'flare.js: 3 type errors in buoySlots add() (rgb.r on ArrayLike)'
status: completed
type: bug
priority: normal
created_at: 2026-11-29T17:22:57Z
updated_at: 2026-11-29T17:24:05Z
---

npm run check fails on shared/flare.js:188 since 48b2b9ea (2026-11-22). The JSDoc union ArrayLike<number> | {r,g,b} has no .r on the array branch. A shared/ change: needs Tom's yes. Fix idea: narrow with 'r' in rgb, or a JSDoc cast. No runtime change.

## Summary of Changes

shared/flare.js add() reads rgb through one cast view: {r?,g?,b?} & ArrayLike<number>. Type-only; the same expressions run. Tom's yes: "Yes, fix flare.js" (2026-11-29). The site check now shows 2 other errors in shared/environment.js:81 (box, on missing from the passOf JSDoc), from 221a3782 and eeb95fdd.
