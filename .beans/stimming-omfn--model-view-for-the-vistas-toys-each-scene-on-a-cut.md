---
# stimming-omfn
title: 'Model view for the Vistas toys: each scene on a cut slab, as an extra mode'
status: todo
type: epic
priority: deferred
created_at: 2026-12-19T20:36:42Z
updated_at: 2026-12-19T20:49:45Z
---

Tom, 2026-12-19: 'bean for model to make all other vista toys into a model if possible (as an extra mode)'.

Model is an extra view of a toy: the same scene on a cut slab of its ground, in the dark, through a long lens. The toy keeps running on the slab, and the bar switches between its own view and Model. The toy's own view stays the default.

Dépanneur (`stimming-sayr`) can take a Model view too. See the pilot note below.

## Rules that apply

- One toy at a time, each with its own child bean and Tom's yes.
- Main-shelf toys go first, S or A tier. Lab toys follow only when Tom names one.
- The slab, its cut edge and the long lens serve many toys. They are proposed as a shared part, never copied from toy to toy.

## First reading of the 19 Vistas

Read from the docs and the code on 2026-12-19. Nothing here is tried yet.

| Toy | Shelf, tier | What the slab holds | Fit |
|---|---|---|---|
| Leaky condo | Main, S | The condo block in its scaffold and tarp | Good: real 3D, one building |
| Flare stack | Main, S | The near rig on a square of sea | Good: real 3D; the sea needs a cut side |
| Railgun | Main, S | The gun and its pylon on the plain | Possible: real 3D; the rock hangs far outside any slab |
| Car wash | Main, S | The place from across the road | Possible: painted by a shader, so the cut goes in its ray code |
| Tornado alley | Main, S | A square of plain under its own storm | Hard: painted by a shader, and the frame time is already over target |
| Subway | Main, C | To scope | Possible: real 3D; tier C goes later |
| Window seat | Main, S | The cabin, cut open | Hard: the view is a moving map; signed off |
| Train Ride | Main, S | One carriage on a strip of line | Hard: the view is a moving map |
| Border Run | Main, S | One carriage on a strip of line | Hard: it shares Train Ride's build |
| Washing line | Lab | The cliff top and its line | Good: real 3D, compact |
| Salmon run | Lab | The weir and its banks | Good: real 3D, compact; the water needs a cut side |
| Night viaduct | Lab | One span, with its traffic | Good: real 3D |
| Phaeton | Lab | The gun and its row of targets | Good: it is a side-on diorama already |
| Wind farm | Lab, S | A few turbines on a square of sea | Possible: real 3D; the depth of the rows is lost |
| Ten seconds | Lab, S | The pad and the marsh | Possible: the rocket leaves the slab |
| Coast and meteor | Lab | The cove and its cliff | Possible: the meteor comes from outside |
| Fog horn | Lab | The harbour mouth | Possible: painted by a shader |
| Lantern lake | Lab | A square of lake | Possible: painted by a shader |
| Ascent | Lab, concept | None: the rocket leaves the ground | Poor |

## Checklist

- [ ] Tom decides whether the hand can turn the model
- [ ] Tom picks the first toy. Proposal: Leaky condo, then Flare stack
- [ ] The slab, the cut edge and the lens proposed as a shared part, with an FX lab card
- [ ] One child bean per toy as Tom names it

## Pilot tried and set aside, 2026-12-19

Tom, 2026-12-19, while the pilot was being built: 'no dont put time in making the moddle view -- just focs on corner'. This bean is deferred until Tom picks it up.

A Model view of Dépanneur's corner ran for one check, then came out of the toy. What it showed:

- The same scene serves both views. The street ends (houses, still snow, far lamps) hide; a slab, the cut snow edge and two house slices show.
- Keep the far lamps in the scene at intensity 0. A change in the number of lights rebuilds every shader.
- Camera for a 20 m slab: 58 m away, 28 degrees off the front, 26 degrees up, lens 23 degrees, near plane 25 m, no fog, near-black sky.
- The cut edge needs a little light of its own (emissive at a tenth), or it reads as black.
- The roof fills a fifth of the frame, so it needs a chimney, a hatch and vents.
- A frame cost about the same as the toy's own view.
