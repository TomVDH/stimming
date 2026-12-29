---
# stimming-3d02
title: 'r187: shared kit sweep, every shared three.js module on 0.170, 0.186.1 and 0.187'
status: in-progress
type: task
priority: high
tags:
    - lane:claude
    - score:19
    - strand:r187
created_at: 2026-12-08T05:05:35Z
updated_at: 2026-12-23T08:13:32Z
parent: stimming-b8fm
blocked_by:
    - stimming-qwaq
    - stimming-mk2z
---

One sweep in place of 11 beans (Tom, 2026-12-23). Modules: cars, clouddeck, edgecity, film-tsl, fire, flashguard-three, megacity, probecam-tsl, rocket, three-post, volnoise. Each must run on 0.170 (Archive and toys not moved yet), 0.186.1 and 0.187.

- [x] Static check of each module against 0.187: names, add-ons, shader chunks, the text each patch looks for, GLSL names and types
- [x] Types: `shared/tsconfig.json` passes on @types/three 0.187.0
- [x] three-post: bloomPass threw on r187. Fixed for both, with `tests/three-post.test.mjs`
- [ ] Each module's reference toy runs clean at r187 (comes with that toy's own move)
