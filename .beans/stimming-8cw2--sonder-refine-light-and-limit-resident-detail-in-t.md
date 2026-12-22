---
# stimming-8cw2
title: 'Sonder: refine light and limit resident detail in the 3D tower spike'
status: in-progress
type: spike
created_at: 2026-12-22T22:07:11Z
updated_at: 2026-12-22T22:07:11Z
---

PR #212, following stimming-pal2. Tom wants lighting fidelity and memory optimisation.

- [x] Add soft shadows, doorway spill, material highlights and reflective glass.
- [ ] Keep detailed 3D near the camera and simplify distant floors.
- [ ] Compare the same views, check walking and update the PR.

## Lighting pass

Seed 7, native 2000×1400 WebGPU. The original furnished tower adds 201.1 MiB above Lite. The new lighting on every floor adds 208.6 MiB above Lite. The CPU build takes 1807 ms, setup 4048 ms. Median ms/frame, forward / reverse order: 1200 mm 7.1 / 7.0, 250 mm 7.7 / 8.0, 71 mm 9.9 / 7.7. System load varied sharply across runs.

Checked the living room and its reflection from inside and the close exterior. The window uses Sonder's mirror. It captures the room once on entry. Outside, a ring of Lite panes stands in for other buildings.
