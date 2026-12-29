---
# stimming-dunu
title: 'Sonder: compare the same sofa in the original and hybrid contact sheet views'
status: completed
type: task
priority: normal
tags:
    - toy:sonder
created_at: 2026-12-28T01:20:30Z
updated_at: 2026-12-28T01:29:39Z
parent: stimming-msj1
---

Tom approved starting with contact sheet comparisons. Keep the tower and shared code unchanged.

- [x] Use one sofa definition and matching views.
- [x] Compare original and hybrid through the contact sheet.
- [x] Verify in pane and test.

## Summary of Changes

Compare 3D opens a paired room from the six sofa tiles (75, 106, 107, two fabrics each). One layout feeds the live room shader and the existing tower hybrid. The camera turns both. The link back restores the tile and page. The window address selects the finish, so it can differ from the old sheet thumbnail. Both sides have clear glass. No shared, tower or shader edits.

Pane: all six on WebGPU, plus 75 and the alternate 106 on WebGL2. Checked 1280×800, 375×812 and 812×375 frames, view switches, drag, arrows, Home and the return link. Root favicon 404 persists. Kept the existing Sonder pin: r187 failed on both shaders (WGSL nodeVar16 redeclaration, migration stimming-sd6v). Syntax and menu parse passed. 107 tests passed, 8 old TODOs. Separate JS type check reports existing sheet-items.js errors.

NEXT: Tom to review the first comparison. Set 75 shows a light cushion on the original and a dark one on the hybrid on both backends. Rounded edges and contact shadows differ too. No visual sign-off.
