---
# stimming-0gt1
title: Type check finds every TypeScript toy
status: completed
type: chore
priority: normal
created_at: 2026-11-29T17:22:29Z
updated_at: 2026-11-29T17:23:06Z
---

Step 1 of docs/plans/ts-starter.md (decision stimming-k3u9).

- [x] tools/check.mjs runs tsc on the site and on each <id>/tsconfig.json
- [x] npm run check calls it
- [x] Every toy passes (the site fails on shared/flare.js: stimming-5vem)
- [x] Plan doc updated

## Summary of Changes

tools/check.mjs runs tsc on tsconfig.json and on each toy with src/main.ts and tsconfig.json. It runs every project and exits non-zero if one fails. The old && chain stopped at the site error, so Railgun and Observatory never ran. Die art and Fake cash join the check; all four toys pass.
