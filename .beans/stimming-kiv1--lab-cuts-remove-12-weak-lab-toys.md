---
# stimming-kiv1
title: 'Lab cuts: remove 12 weak Lab toys'
status: completed
type: task
priority: normal
created_at: 2026-11-29T23:36:27Z
updated_at: 2026-11-29T23:39:01Z
---

Tom, 2026-11-29: do the first cuts. Remove from the Lab: doodlehunt-kimi, dieart, breakers, gears, ulam, peel, cube, hotice, lavaskin, calmjar, slime, aurora. Bench is held: it is a real toy, not an iteration piece.

- [x] Remove the toy folders
- [x] Remove the toys.json entries and the menu fallback tiles
- [x] Remove emblems, favicons, toy docs; mark plans as cut
- [x] Remove the entries in the generated lists
- [x] Check the toy list against folders and tiles; run the build

## Summary of Changes

Removed 12 Lab toys: folders, toys.json entries, 11 fallback tiles (doodlehunt-kimi had none), 4 emblems, 10 favicons, 4 toy docs.
Marked the ulam, peel, calmjar and aurora plans as cut.
Dropped the 12 from docs/inventory-stack.json and fxlab/data.json by hand; their totals are not recomputed.
Kept: docs/qa captures, icon spikes and icon history.
Not checked live: the dev server on 8000 needs a restart (its entry list still holds dieart).
