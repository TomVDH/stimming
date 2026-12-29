---
# stimming-kl8m
title: 'Dijkstra: unused maps preload warning; decide on the 68 MB maps folder'
status: completed
type: bug
priority: normal
tags:
    - toy:dijkstra
created_at: 2026-12-13T09:58:43Z
updated_at: 2026-12-23T08:00:00Z
---

dijkstra/index.html preloads maps/index.json as fetch and the page does not use it in time; Chrome warns on every load. dijkstra/maps holds 184 tracked files, 68 MB, past the 10 MB top (hard rule 12); the page fetched 0.5 MB.

- [ ] Remove or fix the preload; console clean
- [ ] Tom decides whether the maps stay in the repo

Review: https://claude.ai/artifact/MM5T8k9MdWnXmUqCCjPL6a (2026-12-13, main at abf0c15). Re-verify against main before work.

## Check against main (2026-12-23)

- The `maps/index.json` preload is gone from `dijkstra/index.html`. The page still fetches it on demand from `dijkstra/src/main.ts`, which is not a preload.
- `dijkstra/maps` is 1.4 MB on main, so the 68 MB question no longer applies. Tom's note on the maps stays unticked.
