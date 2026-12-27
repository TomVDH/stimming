---
# stimming-dn97
title: 'Green sedan: a viewer page of its own'
status: todo
type: task
priority: normal
created_at: 2026-12-26T22:02:13Z
updated_at: 2026-12-27T00:11:58Z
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

## 2026-12-26, 16:10: the module code is in shared/vehicles

Tom: "Yes, merge it in" (to: bring the car's module code into shared/vehicles).

- [x] car.ts and meshwork.ts from the working copy. Their base was the last commit of both files, so no line of another session changed. sizes.ts needed no change.
- [x] New: compactface.ts and compacthide.ts (empty pictures), compactplate.ts (the rear plate on a canvas). tools/build.mjs builds them.
- [x] Toys still draw the older body. With it the near car has one more mesh (cabin cloth): 17 draw calls on the bench card, 241,774 triangles as before.
- [x] Seen on the Vehicles bench card and in Transit hub with ?rare: no shader error. New on the older body: tighter red halos, and a small halo of the third brake light with no lamp under it.
- [x] Tests: 47 of 47 in the vehicle and bench files. The fake canvas of two tests takes the plate's calls. One count goes from 6 to 7.
- [x] A build step that writes the levels for the module (step 6, 2026-12-26, 16:45). The toys draw the Blender model.
- [ ] makeVehicles().cars() does not pass plate or reverse yet.

## 2026-12-26, 16:45: the toys draw the Blender model

Tom: "Yes, build step" (to: write the build step that gives the toys the Blender model).

- [x] tools/compact-sedan/build/step6_module.mjs packs a level: places in 1/12000 m, ways in 127 steps, corners that are alike as one point. It stops when a corner moves by more than half a step. All three levels pass.
- [x] shared/vehicles/compactnear/level1.js is level 1: 3.9 MB, 2.0 MB zipped, with the pictures of the dials and the leather. Levels 0 (10.8 MB) and 2 (1.4 MB) are in the notes folder, not in the repository.
- [x] shared/vehicles/compactnear.ts unpacks it. car.ts loads it before the first car, only on a page with the rare car. If the file does not load, the car has its first body.
- [x] rareCar() gives one answer for a page. Before, each call rolled again, so two parts of a page could disagree.
- [x] compactface.ts and compacthide.ts are gone: the level file holds both pictures.
- [x] The Vehicles card and the city workbench load the model always.
- [x] Numbers: 211,892 triangles (the first body: 241,774), 23 meshes (the first body: 15). On the Vehicles card: 25 draw calls, 211,922 triangles.
- [x] Transit hub with ?rare, counted at the WebGL calls in a hidden pane: 241 draw calls a frame, against 172 without the rare car. The car is drawn three times a frame, so it costs 69 calls (the first body: about 45). The limit of the toy is 250.
- [x] Seen: the Vehicles card (front, side, three-quarter views), Transit hub and Robot car park with ?rare, the city workbench. No shader error. In the two toys the car was too small in the picture to judge its look.
- [x] Tests: tests/compactnear.test.mjs, 3 of 3. Whole suite: 2166 tests, 2 fail, neither in this work (docs/query-flags.md; one car park silo test that passes alone).
- [ ] tag.json and gone.json, which step 6 reads, are not in the repository (32 MB and 0.2 MB). A later step 4 can write the old parts from the Blender file.
- [ ] The first body (compact.ts, compactskin.ts, compactlamp.ts, compactwheel.ts) stays as the fallback. It can go when the level file is trusted.
- [ ] The toys wait for 2 MB more on a page with the rare car.
- [ ] makeVehicles().cars() does not pass plate or reverse yet.

## 2026-12-26, 17:11: Astra has the model

Tom: "astra has taken ver", then "Yes, Astra has it" (to: has Astra taken over all model work on the car).

- Astra is Tom's GPT session. It works from the hand-over package of 2026-12-26.
- No Claude session does model work on the car until Tom says so: shape, levels, door handles, PBR.
- A model that comes back goes through steps 1 to 6 in tools/compact-sedan/build/. Step 6 writes shared/vehicles/compactnear/level1.js for the toys.
- The package was made before step 6 and hide.mjs existed. It does not hold them.
- Still Tom's to start: the viewer page, the diorama plan (stimming-tr5e).
