---
# stimming-3kg4
title: 'Planetarium: camera cuts per world, picked under Dev or with C'
status: in-progress
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T03:14:26Z
updated_at: 2026-12-14T20:11:57Z
parent: stimming-f492
---


Tom (2026-12-06): 'where can i toggle or test my special camera cuts -- we will have min 2 per planet'; then 'Yes, build it'.

Each world gets at least two fixed shots. Dev > Cameras has one row per world; C steps the shown world's cuts; L, a drag, the wheel or a world change go back to the free view.

## Checklist
- [x] view/cuts.ts: the Cut type, each world's cuts, poseOf (pure)
- [x] tests/planetarium-cuts.test.mjs
- [x] main.ts: place the cut after the rig; leave it on L, drag, wheel, world change
- [x] bar.ts: Dev > Cameras rows, the C key, the help line
- [ ] Tom judges each cut live
- [x] Toy doc: Dev, Keys and Files rows
- [ ] Build, check, tests; ?gl and ?gpu; 375 x 812 and 812 x 375; reduced motion
