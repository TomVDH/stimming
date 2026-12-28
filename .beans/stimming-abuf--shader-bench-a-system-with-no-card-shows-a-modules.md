---
# stimming-abuf
title: 'Shader bench: a system with no card shows a module''s picture on the home'
status: completed
type: task
priority: normal
created_at: 2026-12-28T03:40:42Z
updated_at: 2026-12-28T03:58:04Z
parent: stimming-sluc
---

Tom, 2026-12-27: 'Show module's picture'. Smoke, gas and fire and Sea have no card, so the home shows them with no picture.

- [x] home.js: a system with no card takes the picture of its first module that has one
- [x] Test, check the home
- [x] Commit, push

## Summary of Changes

shaderbench/home.js: a system with no card of its own shows the picture of its first module that has one, and the picture opens that module's card. Smoke, gas and fire shows Fire; Sea shows Water. A system with a card keeps its own picture.
tests/shaderbench-home.test.mjs has the rule. Tests: 2854 pass, 1 fail (docs/query-flags.md, known).
