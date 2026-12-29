---
# stimming-47vn
title: 'TV tree: model viewer, refine, TypeScript port'
status: in-progress
type: task
priority: normal
tags:
    - toy:tvtree
created_at: 2026-12-07T01:07:17Z
updated_at: 2026-12-14T20:08:05Z
---


Tom, 2026-12-06: "get a model viewer for all things in here -- and to seriously refine -- add new tv models etc etc -- and to clean up controls easter eggs and graphics and bring this into typescript and shared modules -- lets not change style yet".

Runs beside stimming-7i4b (programme overhaul). This bean never edits channels.js, channels-classic.js, channels.html or tests/tvtree-channels.test.mjs. The library contract stays as it is.

## Checklist

- [x] Plan agreed with Tom
- [x] TypeScript port in tvtree/src/: one module per model builder, no visible change
- [x] Geometry check: every model matches the old build (46 checks, bit for bit, shaders as text)
- [x] Frame check in the in-app pane: desktop and 375 x 812, every act and key, clean console
- [x] Model viewer page (noindex): every model alone, orbit camera (tvtree/viewer.html)
- [x] Audit of controls, eggs and graphics; Tom picks the cleanups
- [ ] Cleanups, one at a time, each seen by Tom
  - [x] Controls 1: a held TV follows the hand; the cord pays out, then reels in (Tom: 'Commit it')
  - [x] Controls 2: a sideways drag no longer spins the TV (Tom: 'Commit it')
  - [x] Controls 3: a press up to about 20 px beside a TV takes the TV (Tom: 'Commit it')
  - [x] Controls 4: a hold takes 450 ms and switches on release; Tom: 'Both', 'Commit it'
  - [x] Scene 1: the moonlit far ground reads as a blue stripe across the frame (fixed: smooth, faint, fades before the edge; Tom: 'Commit it')
  - [ ] Scene 2: the shrubs read as faceted rocks
  - [x] Scene 3: the dark lantern is hard to find to click (a faint ember in the glass; Tom: 'Commit it')
  - [x] Controls 5: a drop passes the picture to the TV under the carried TV, not under the pointer (Tom: 'Commit it')
- [ ] New TV models, Tom picks which, each seen by Tom (20 trial kinds in the viewer, All trial sets)
- [ ] Shared-module candidates proposed (own beans for shared/)
- [ ] docs/toys/tvtree.md current

## Plan (proposed to Tom, 2026-12-06)

1. TypeScript port, no visible change. Proof: a probe page compares every model's vertex data with the old build, then a frame check.
2. Model viewer: tvtree/viewer.html, noindex, orbit camera, stage or plain light.
3. Audit list; Tom picks cleanups; one at a time.
4. New TV models in today's style; Tom picks from viewer stills.
5. Shared-module candidates, proposals only.

## Touch-ups (Tom, 2026-12-06)

- [x] Chrome lip round every bezel
- [x] Slight PBR on every set: lacquer case, gloss bezel, sheen on trim and dark parts, polished chrome, roughness grain

- [x] The toy runs only the new programmes; the Programmes row is gone (Tom, 2026-12-06)

- [x] Viewer: one set at a time, ← → and Prev/Next through all 26, programmes run, Shuffle (S) (Tom, 2026-12-06)

- [x] The tree deals a random kind to each place, tall trials left out (Tom, 2026-12-06)

## Stopped here (2026-12-06)

- Done today: five control fixes, the ground stripe, the lantern ember.
- Next: Scene 2 (the shrubs read as rocks), then the eggs and full-screen background effects.
- The TALL trial kinds stay off the tree until Tom picks.
