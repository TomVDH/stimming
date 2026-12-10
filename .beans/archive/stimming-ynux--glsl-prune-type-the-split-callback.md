---
# stimming-ynux
title: 'GLSL prune: type the split callback'
status: completed
type: task
priority: normal
created_at: 2026-12-01T04:58:58Z
updated_at: 2026-12-01T05:01:24Z
parent: stimming-3s8z
---

Fix the strict TypeScript diagnostic exposed by the Foghorn port without changing runtime code.

- [x] Add JSDoc types to the split callback parameters
- [x] Verify strict checking for shared/glsl-prune.js
- [x] Open and review a PR
- [x] Merge the PR so Foghorn can continue

## Summary of Changes

Added JSDoc types to the GLSL split callback. Runtime code is unchanged. Standalone strict checking passed. PR #114 merged as `0a37a6e9`.
