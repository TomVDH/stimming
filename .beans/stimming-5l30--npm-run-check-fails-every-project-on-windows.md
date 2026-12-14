---
# stimming-5l30
title: npm run check fails every project on Windows
status: completed
type: bug
priority: normal
created_at: 2026-12-13T19:47:04Z
updated_at: 2026-12-13T19:52:34Z
---

tools/check.mjs starts node_modules/.bin/tsc, a shell shim that Windows cannot spawn. All projects report FAIL.

- [x] Start tsc through node
- [x] npm run check runs on Windows
