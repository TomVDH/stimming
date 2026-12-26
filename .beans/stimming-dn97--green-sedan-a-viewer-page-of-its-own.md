---
# stimming-dn97
title: 'Green sedan: a viewer page of its own'
status: todo
type: task
created_at: 2026-12-26T22:02:13Z
updated_at: 2026-12-26T22:02:13Z
---

Tom, 2026-12-26, asked what the car's separate thing is, a viewer page of its own or the diorama: "both -- we will". Earlier the same day: "we should pull this out to its separate thing since the car model is in a good state".

This bean is the viewer page. The diorama is stimming-tr5e (plan only). The car's work item is stimming-9qdv.

## Facts

- The viewer is a git-ignored test page now, built from a working copy outside the repository.
- The working copy differs from the repository in car.ts, meshwork.ts and sizes.ts, and adds compactface.ts, compacthide.ts and compactplate.ts.
- The mesh data comes from Blender. The full-detail bundle is 22.8 MB, the middle one 9.1 MB.
- The Transit hub chat adds freight rows to sizes.ts, index.ts and tools/build.mjs. Car lines go in as hunks.

## Open, for Tom

- [ ] Tom's yes to put the car code into shared/vehicles/ (AGENTS.md rule 3).
- [ ] Which detail levels the page ships. The size budget is 10 MB at most (rule 12). Full detail is over it as it stands.
- [ ] The folder and the plain name of the page. It is a workbench (noindex), not a toy (rule 14).

## Steps, after his yes

- [ ] Car code and mesh data into the repository, type check and tests green.
- [ ] The page: viewer, drive mode, plates, lights, self shadow.
- [ ] Check at full detail first, then the lower levels, in the in-app pane.
