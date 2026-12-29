---
# stimming-sgly
title: 'Planetarium: drop the Dev frame-rate counter'
status: completed
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T08:06:58Z
updated_at: 2026-12-14T20:09:16Z
---


Tom, 2026-12-07: 'lets take these off verywhere..' (the ?dev counter: Camera fps, cap, Toy fps). Planetarium is the only toy that draws it (view/post.ts).

- [x] Remove the counter from view/post.ts
- [x] Fix the toy doc's Dev row
- [x] Check live; commit

## Summary of Changes

The Dev frame-rate counter is gone from Planetarium's post.ts. The code left HEAD in b125f69f, which took the whole file. This commit fixes the Dev row in docs/toys/planetarium.md.
