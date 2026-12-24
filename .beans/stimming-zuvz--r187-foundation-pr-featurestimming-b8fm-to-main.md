---
# stimming-zuvz
title: 'r187 foundation PR: standard, types, audit tool and spikes, from today''s main'
status: completed
type: task
priority: high
tags:
    - lane:claude
    - score:21
    - strand:r187
created_at: 2026-12-08T06:27:45Z
updated_at: 2026-12-24T04:31:59Z
parent: stimming-b8fm
---

Rebuilt on main of 2026-12-23 (Tom: "0.187, clean up and start"). The old branch `feature/stimming-b8fm` stays as history. The PR also carries the shared kit sweep and the pilot, one commit each.

- [x] The six commits of the old branch, on today's main
- [x] npm run check on every project
- [x] Tom reviews and merges ("Merge all three", 2026-12-23)

2026-12-23, before the merge: Gas giant dive began to use `shared/star/noise.ts`, whose `// @ts-nocheck` functions took no typed arguments. The four functions now take `[Node<'vec3'>]`. Types only; the built JS is the same.
