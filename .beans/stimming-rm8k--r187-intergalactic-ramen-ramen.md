---
# stimming-rm8k
title: 'r187: Intergalactic Ramen (ramen)'
status: in-progress
type: task
priority: low
tags:
    - strand:r187
    - lane:claude
    - shelf:slate
    - toy:ramen
created_at: 2026-12-23T08:13:32Z
updated_at: 2026-12-28T04:19:02Z
parent: stimming-1ls8
blocked_by:
    - stimming-3d02
---

Move Intergalactic Ramen to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Added 2026-12-23: the toy came after the audit of 2026-12-07.

Shelf slate · renderer webgpu · 0.186.1 to 0.187.0

- [x] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] No console error, no three.js deprecation warning
- [x] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [x] Tom reviewed the bowl and chose to keep r187.
- [x] Commit: Three r187: Intergalactic Ramen (stimming-rm8k)

Tom approved a Ramen-only r187 trial with a comparison on WebGPU and WebGL2. Ramen imports none of the eleven modules in stimming-3d02. Leave the shared review untouched.

## Summary of Changes

Ramen uses the standard 0.187.0 import map. The opening bowl matched the r186 reference on WebGPU and WebGL2 with the same ingredient rotations. Both backends drew all eleven ingredients at 1280 × 800, 375 × 812 and 812 × 375 on Standard and High. With reduced motion simulated, pointer movement left the camera still and the arrow key stirred the broth. Clear and throw worked. Ramen passed TypeScript and both cooking tests.

No new errors or Three.js deprecation warnings. The existing missing favicon returns 404. Three.js still warns about an undefined material side. No shared changes or toy sign-off.

NEXT: Recheck the console after the favicon and material warning are addressed.
