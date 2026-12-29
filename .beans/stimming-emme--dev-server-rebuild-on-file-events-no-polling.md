---
# stimming-emme
title: 'Dev server: rebuild on file events, no polling'
status: completed
type: task
priority: normal
tags:
    - tooling
created_at: 2026-12-29T07:45:41Z
updated_at: 2026-12-29T07:49:16Z
---

npm run dev uses over 4 cores while idle on Windows: tools/build.mjs --dev starts one polling esbuild watcher per build (145). Port 8000 pages timed out after 20 s.

- [x] Watch source folders with file events and rebuild only the builds that read them
- [x] Serve files from an empty esbuild context
- [x] Check idle load, a toy change, a shared change and a broken file on Windows

## Summary of Changes

tools/build.mjs --dev watches each source folder with fs.watch and rebuilds only the builds that read it. Idle load on Windows went from about 4.3 cores to 0. Checked on Windows only; not on Mac or Linux.
