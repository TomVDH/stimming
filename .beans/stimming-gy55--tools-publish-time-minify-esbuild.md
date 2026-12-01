---
# stimming-gy55
title: 'Tools: publish-time minify (esbuild)'
status: in-progress
type: task
priority: normal
created_at: 2026-12-01T02:13:16Z
updated_at: 2026-12-01T02:15:37Z
---

The Pages build minifies JS, CSS and inline HTML scripts/styles in _site and drops comments. Source stays untouched. Tom, 2026-11-30: publish only, inline JS/CSS only, no new library.

- [x] tools/minify.mjs
- [x] Workflow step and build.mjs minify
- [x] Test on a scratch _site
- [x] Docs
- [ ] Live check after deploy
