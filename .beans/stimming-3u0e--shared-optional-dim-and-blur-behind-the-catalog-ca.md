---
# stimming-3u0e
title: 'Shared: optional dim and blur behind the catalog card and article'
status: completed
type: task
priority: normal
created_at: 2026-12-07T09:05:23Z
updated_at: 2026-12-07T09:21:36Z
parent: stimming-0gb2
---

Tom (2026-12-07): "we want optional darkening for intro card and article card -- incl blur backgorund"; picked: whole stage, dim + blur.
Hard rule 3: `shared/catalog/`; Tom asked for it.
A veil on the stage under the card and the article, off by default; a Settings switch turns it on. Planetarium first; Star Chart and Deep Field after Tom judges.

- [x] `veil.ts`: one veil a stage, held by the card and the article
- [x] Card and article take a `shade` option
- [x] Planetarium: Settings switch
- [x] Tom judges; commit (Planetarium)
- [x] Star Chart (Tom, 2026-12-07: 'Commit both')
- [x] Deep Field (Tom, 2026-12-07: 'Good, commit')

## Summary of Changes

`shared/catalog/veil.ts` and `veil.css`: one veil a stage, a dim and an 8 px blur, held by the card and the article. Each toy turns it on with a Settings row, Card backdrop, off by default: Planetarium (1d9f48b0), Star Chart (d6d56b2f), Deep Field.
