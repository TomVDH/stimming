---
# stimming-yk9o
title: 'Megacity: accept an optional raster hit in the room shader generator'
status: in-progress
type: task
priority: normal
created_at: 2026-12-28T05:02:09Z
updated_at: 2026-12-28T07:08:37Z
parent: stimming-msj1
---

Tom approved an optional mesh input in the shared generator, in its own branch and PR. For stimming-2v04. Shader bench (stimming-sluc): the room kit keeps all light, finish and window logic. Only Sonder’s experiment opts in.

- [x] Add the optional input at generation.
- [x] Check regeneration and unchanged default paths.
- [ ] Review and prepare the PR.


## Review

The optional input is limited to the general full shader. Regeneration and graph tests pass. After removing the optional branches and expanding the paint helper, the default source matches the parent byte for byte. No production caller opts in. The branch still needs a remote PR and code review. SSH cannot resolve the local UID, HTTPS cannot resolve github.com and gh reports an invalid login.

Shader bench report (stimming-sluc): fix the seed rounding in the approved optional mesh input. In a browser-only test, keeping the seed product separate from the addition in rmRoom reduced the failing check from 6.77 to 0.10. Leave the default graph as it was.

- [x] Verify mesh seed rounding on WebGPU and WebGL2 and check the default graph.

The mesh adapter identifies the WebGPU backend. For direct, nonnegative seed inputs in the mesh version of rmRoom, the generator keeps the seed product separate from the addition. Both backends pass all twelve lighting checks. Applying the operation to WebGL2 changed the red room by 6.70/255, so it retains the original graph. After resolving the non-mesh alias the generated function matches its parent exactly. Regeneration, graph and signed-coordinate tests passed. The PR draft is current; the remote still rejects access.
