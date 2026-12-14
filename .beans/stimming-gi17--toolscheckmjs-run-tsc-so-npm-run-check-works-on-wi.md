---
# stimming-gi17
title: 'tools/check.mjs: run tsc so npm run check works on Windows'
status: scrapped
type: bug
priority: normal
created_at: 2026-12-13T09:58:37Z
updated_at: 2026-12-14T11:16:11Z
---


npm run check fails 98 of 98 projects on Windows. check.mjs spawns node_modules/.bin/tsc with spawnSync and no shell, so the tsc.cmd shim never runs. npx tsc -p <toy> --noEmit passes.

- [ ] Spawn tsc.cmd on win32, or run node with typescript/bin/tsc
- [ ] npm run check passes on Windows and macOS

Review: https://claude.ai/artifact/MM5T8k9MdWnXmUqCCjPL6a (2026-12-13, main at abf0c15). Re-verify against main before work.

## Reasons for Scrapping
Duplicate of stimming-5l30, which fixed tools/check.mjs.
