---
# stimming-12vi
title: 'Sonder: match sofa cushion colours in the hybrid comparison'
status: completed
type: bug
priority: normal
tags:
    - toy:sonder
created_at: 2026-12-28T02:53:34Z
updated_at: 2026-12-28T03:02:32Z
parent: stimming-msj1
---

Follow-up to stimming-dunu, set 75. Keep production unchanged.

- [x] Trace the mismatch on the original and hybrid.
- [x] Fix the cause and cover it with a regression check.
- [x] Check all sofa pairs, the two backends and the single tower.

Shader bench report (stimming-sluc), before editing the hybrid: the existing rmFurnPaint call gets an interpolated centre. Set 75 gave RGB 153/141/131 and 38/34/33 at the same cushion pixel. Passing the centre from the contact table gave 153/141/131 on both sides. Reuse the existing box data for the cushion centre only. No room furniture card exists. No new shader, shared edits or live toy changes.

## Summary of Changes

The hybrid uses the centre of each cushion’s contact box for the shared cloth calculation. The live toy and shared modules are unchanged. Added tests/sonder-cushions.html and documented the check.

All ten cushion samples matched across six sofa entries on WebGPU and WebGL2. Checked 812×375, 375×812 and 1280×800. The seed 7 tower switched from hybrid to original and back with 923 rooms. Syntax and menu parse passed. 107 Node tests passed, 8 existing TODOs. The root favicon still returns 404.

NEXT: Tom to review set 75. Rounded edges and differences in contact shadows remain outside this fix.
