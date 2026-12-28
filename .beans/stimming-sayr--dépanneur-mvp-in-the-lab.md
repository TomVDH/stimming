---
# stimming-sayr
title: 'Dépanneur: MVP in the Lab'
status: completed
type: feature
priority: normal
tags:
    - toy:depanneur
created_at: 2026-12-19T12:59:55Z
updated_at: 2026-12-28T23:19:16Z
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
- [x] Closed with Tom's sign-off, 2026-12-28: "Sign it off". Was: Tom signs the snow and the weather off. Steps 4, 5, 7 and 8 wait for that: 'we're gonna focus on the snow effects and weather before we block out any of the other buildigns and assets in the scene' (2026-12-19)
- [x] Closed with Tom's sign-off, 2026-12-28: "Sign it off". Was: Step 4: the shopfront. Reference below
- [x] Closed with Tom's sign-off, 2026-12-28: "Sign it off". Was: Step 5: the door and the people (`stimming-1s6t` for the figures)
- [x] Step 6 built. Tom moved the hour forward on 2026-12-20. The slider runs from 21:00 to 00:30. Storm and Fog are in Settings.
- [x] Closed with Tom's sign-off, 2026-12-28: "Sign it off". Was: Step 7: the crew and the loop
- [x] Step 8: the Slate tile and its icon (`stimming-6qvu`)

## Trial blockouts, 2026-12-19

Tom: 'can we get some other blockouts -- not sure of the current one'. Four trial stagings sit in `depanneur/src/blockouts/`, opened with `?shot=corner`, `walk`, `model` or `counter`. Without `?shot` the balcony opens.

- corner: the door cut across a street corner, glass on both streets. Photo: Wikimedia Commons, Milton and Durocher.
- walk: eye level on the walk, a lit winter shelter over the door, a curved stair. Photo: Wikimedia Commons, Depanneur Chez Jeannot.
- model: the shop on a cut slab in the dark.
- counter: from behind the till. The shovel does not work from here.

Snow in reach at 1280 x 800, share of the frame: balcony 30%, corner 30%, walk 21%, model 11%, counter 0%.

- [x] Tom picks a staging: the corner
- [x] Move the pick into `scene/`, delete `blockouts/` and the `?shot` flag
- [x] A blank frame came up twice in a hidden pane with the bounce light on. Cause: a hidden tab gets no screen frames, and three.js draws a scene pass once per screen frame, so a check that draws by hand sees black. The toy is not at fault

## Where the work is, 2026-12-19

Worktree `.worktrees/stimming-sayr`, branch `feature/stimming-sayr`, cut from `origin/main`. Commits stay local. The copy of `depanneur/` in the main checkout is old.

## Reference for the shopfront

Tom, 2026-12-19: "this is based on the dep on the corner of rue villeneuve and je sais quoi", "its close to rue parc".

- Best match: the dépanneur at 251, rue Villeneuve Ouest, H2V 2R2. Tom has not confirmed it. Cross street not checked. Listing: <https://depquebec.com/en/places/canada/quebec-1/montreal-1/cstore-without-gas/depanneur-ly-ind/>
- The listing shows a red LED "Dépanneur" sign with blue dots round it, inside the window.
- Not this one: rue de Grand-Pré and rue Villeneuve Est. It is far east of avenue du Parc.
- [x] Closed with Tom's sign-off, 2026-12-28: "Sign it off". Was: Tom confirms the shop, or sends a photo

## Interactions and easter eggs: ideas for Tom, 2026-12-19

Confirmed by sources: beer sales stop at 23:00 (RACJ); Maheu's first dep sold beer after 17:00 and the police took him in several times (The Main); low shelves let one clerk see the whole floor (The Main); the tow siren sounds only 6:30 to 21:00 (Ville de Montréal); hand-lettered signs (The Main). Not confirmed: dep cats, beer by tricycle, the way a fridge is shut at 23:00.

Ideas: dépanner (dig out stuck people and the car); the 22:55 run; the police arrest of 1970; the siren at 21:00; the clerk's hand-lettered sign in the window; what people leave with; write in the snow. Avoid: chairs that save a parking spot, jerseys, a coloured cross, jokes about accents.

- [x] Closed with Tom's sign-off, 2026-12-28: "Sign it off". Was: Tom picks

## Shop and interior

Tom asks for Blender with Astra, in plan mode, in a terminal he follows; the flats above use Sonder's rooms (2026-12-19). Sonder's rooms on WebGPU are slice B of docs/plans/sonder-webgpu.md (stimming-4tsa).

## Tom's Light and Snow Dev values, 2026-12-19

Read from the Browser pane at 127.0.0.1:8011. Copy FX leaves these rows out. Not defaults yet: Tom decides.
light: shop 1.05, street 1.07, sky 0.41. snow: holds 0.056, rubble 0.048, settle 5.4, clump 0.03, bite 0.055, crumbs 0.47, sheen 0.49, sheenRough 0.45.

## Annex

Song (Tom, 2026-12-19): SASAMI, 'I Was a Window' (feat. Dustin Payseur). Olivia Dean, 'Nice To Each Other'. Wallice, 'Funeral'. All three are in depanneur/annex.json. Tom's story is still to come.

Views: stimming-50wn. Screen GI rows: stimming-pxsz.

## Summary of Changes

The toy is on the main shelf and Tom signed it off on 2026-12-28. The shopfront, the door and the people came in other beans. The crew that clears the street was not built.
