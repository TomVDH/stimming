---
# stimming-li1c
title: 'Shared: backend.ts (forceGL, visibleDeadline)'
status: in-progress
type: task
priority: normal
created_at: 2026-12-13T09:58:38Z
updated_at: 2026-12-23T07:00:00Z
parent: stimming-f492
---

Four copies of the same file: beer, cauldron, deepfield and planetarium src/backend.ts.

Hard rule 3: a shared/ change needs Tom's yes before the edit. A port changes no logic; each toy adopts in its own bean.

- [x] Tom's yes (2026-12-13)
- [x] shared/backend.ts with its tests
- [x] Adoption: Planetarium, Deep Field, Beer, Cauldron and Ramen take `forceGL` and `visibleDeadline`; their copies are gone (2026-12-23)
- [ ] Tom's look: each toy starts on a real GPU, `?gpu` and `?gl`

Review: https://claude.ai/artifact/MM5T8k9MdWnXmUqCCjPL6a (2026-12-13, main at abf0c15). Re-verify against main before work.
