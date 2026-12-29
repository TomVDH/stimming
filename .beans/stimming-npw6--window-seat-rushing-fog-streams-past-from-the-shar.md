---
# stimming-npw6
title: 'Window seat: Rushing fog streams past, from the shared module'
status: in-progress
type: task
priority: normal
tags:
    - toy:window
created_at: 2026-12-23T10:31:54Z
updated_at: 2026-12-23T10:48:15Z
parent: stimming-ontp
---

Tom, 2026-12-23: "rushing fog is missing still".

Causes:
- At Storm 0 to 0.3 the toy made no fog at all. In a storm a bank came about every 140 s at full, and far less often below.
- The fog had one flat grey light, so nothing seemed to move.
- In thick fog the far view was skipped and stayed black behind the near fog.

- [x] The outside pass and the wing use RUSH_FOG from shared/fogvolume.js; the two copies are gone
- [x] The fog shows light and dark as it streams aft
- [x] Calm air has short passes through thin cloud; none with reduced motion
- [x] Dev rows: Rushing fog
- [x] Checked in the pane: calm, storm, dusk; tests pass (reduced motion and frame rate not checked in the pane)
- [x] docs/toys/window.md and shared/AGENTS.md match
- [ ] Tom's look
