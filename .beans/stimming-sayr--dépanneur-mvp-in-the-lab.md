---
# stimming-sayr
title: 'Dépanneur: MVP in the Lab'
status: in-progress
type: feature
priority: normal
tags:
    - toy:depanneur
created_at: 2026-12-19T12:59:55Z
updated_at: 2026-12-19T21:40:07Z
---

New toy (Tom, 2026-12-19): "new stimming potential s - tier -- this is a nightly scene of a depanneur". Tom picked the snow shift: "Go with the snow shift".

Id: `depanneur`. Stack type: Compute (three.js 0.186.1 WebGPU, TSL; WebGL2 fallback). TypeScript in `depanneur/src/`.
Design: `docs/plans/depanneur.md`.

## Checklist

- [x] Tom approves the design (2026-12-19: "Approve with figures")
- [x] Implementation plan, one step per thing Tom judges
- [x] Step 1 built: the blockout. Uncommitted; it waits for Tom's verdict on the shot and the light
- [x] Step 1: frame time: 5.5 to 6 ms at 1249 x 784, the shovel adds 3 to 5 ms while it pushes
- [x] Step 2 built: the shovel scrapes to the asphalt. Waits for Tom's verdict
- [x] Step 3 built: feathered Worley snow with a satin sheen, falling snow, gusts, refill. Waits for Tom's verdict
- [ ] Tom signs the snow and the weather off. Steps 4 to 8 wait for that: 'we're gonna focus on the snow effects and weather before we block out any of the other buildigns and assets in the scene' (2026-12-19)
- [ ] Step 4: the shopfront
- [ ] Step 5: the door and the people (`stimming-1s6t` for the figures)
- [ ] Step 6: the hour
- [ ] Step 7: the crew and the loop
- [ ] Step 8: the Lab tile

## Trial blockouts, 2026-12-19

Tom: 'can we get some other blockouts -- not sure of the current one'. Four trial stagings sit in `depanneur/src/blockouts/`, opened with `?shot=corner`, `walk`, `model` or `counter`. Without `?shot` the balcony opens.

- corner: the door cut across a street corner, glass on both streets. Photo: Wikimedia Commons, Milton and Durocher.
- walk: eye level on the walk, a lit winter shelter over the door, a curved stair. Photo: Wikimedia Commons, Depanneur Chez Jeannot.
- model: the shop on a cut slab in the dark.
- counter: from behind the till. The shovel does not work from here.

Snow in reach at 1280 x 800, share of the frame: balcony 30%, corner 30%, walk 21%, model 11%, counter 0%.

- [x] Tom picks a staging: the corner
- [x] Move the pick into `scene/`, delete `blockouts/` and the `?shot` flag
- [ ] A blank frame came up twice in a hidden pane with the bounce light on; seven later checks in view were fine. Find the cause

## Where the work is, 2026-12-19

Worktree `.worktrees/stimming-sayr`, branch `feature/stimming-sayr`, cut from `origin/main`. Nothing is committed. The copy of `depanneur/` in the main checkout is old.
