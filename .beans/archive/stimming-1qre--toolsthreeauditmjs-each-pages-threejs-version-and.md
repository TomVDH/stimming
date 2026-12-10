---
# stimming-1qre
title: 'tools/threeaudit.mjs: each page''s three.js version and lane progress'
status: completed
type: task
priority: high
tags:
    - lane:kimi-a
    - score:19
    - strand:r187
created_at: 2026-12-08T05:05:34Z
updated_at: 2026-12-08T05:18:47Z
parent: stimming-b8fm
---

Kimi write. Lists each page's three version from its importmap (0.170, 0.186.1, r187, none), its shelf from toys.json, and stale importmaps on pages that never load three.

- [x] Brief
- [x] Run
- [x] Check and commit

## Summary of Changes

Kimi A wrote tools/threeaudit.mjs and tests/threeaudit.test.mjs (5 pass). Claude added the unbuilt state: 9 toys.json entries (8 Slate, 1 Lab) have no page; they are born on the standard. --todo: 84 toys (Main 36, Slate 28, Lab 20).
