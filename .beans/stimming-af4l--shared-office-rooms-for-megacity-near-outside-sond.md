---
# stimming-af4l
title: 'Shared: office rooms for megacity near, outside Sonder'
status: todo
type: task
tags:
    - shelf:link
    - toy:drone
created_at: 2026-12-18T18:47:59Z
updated_at: 2026-12-18T18:47:59Z
parent: stimming-vk1p
---

Needs Tom's yes before the edit (AGENTS.md rule 3). Worktree and PR (`docs/standards/process.md`).

Zena Wash (stimming-5j4s) needs an office facade with interior-mapped rooms. Today only Sonder imports `shared/megacity/near/rooms.js` and `near/sets.js`.

- [ ] A second toy can build a room book with no Sonder imports
- [ ] Office set rows in `near/sets.js`: desks, monitors, ceiling panels, plants, a meeting table
- [ ] Bump the shader cache keys on any shader change (`rooms-near-N`, `rooms-slab-N`)
- [ ] Sonder's look unchanged: `node --test tests/sonder*.mjs tests/rooms*.mjs tests/vancouver.test.mjs`
- [ ] Tom compares Sonder before and after
- [ ] `/code-review` before merge
