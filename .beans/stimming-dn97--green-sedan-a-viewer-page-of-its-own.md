---
# stimming-dn97
title: 'Green sedan: a viewer page of its own'
status: todo
type: task
priority: normal
created_at: 2026-12-26T22:02:13Z
updated_at: 2026-12-26T22:15:19Z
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

## 2026-12-26, Tom on the own track

Tom: "we are pulling out this vehicle now into its own little project because we're going to fine-tune the model, we're going to fine-tune the viewer, and perhaps we're going to do something fun with it." And: "we want to make sure that we can bring it back into the shared vehicle module". And: "we obviously want the LOD models to go into the shared vehicle module", once the model is "completely fleshed out and done".

How the way back stays open (Claude's reading, for Tom to confirm):

- The car's track keeps one contract with the module: the Blender export per level (the lamp and wheel data files) and the reader in car.ts (compactBody). The track changes shapes and the viewer, not that contract.
- [ ] A check that runs the module's own type check and tests against the track's export, so a break shows at once.
- [ ] The three levels go into shared/vehicles/ when Tom calls the model done. The module's triangle budget decides which level traffic uses.
- [ ] Level clean-up comes first: arch lips, sunroof frame, lid seam corner, fuel door line (see stimming-9qdv).
