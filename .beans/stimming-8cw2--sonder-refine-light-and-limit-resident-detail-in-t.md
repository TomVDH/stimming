---
# stimming-8cw2
title: 'Sonder: refine light and limit resident detail in the 3D tower spike'
status: completed
type: spike
priority: normal
tags:
    - toy:sonder
created_at: 2026-12-22T22:07:11Z
updated_at: 2026-12-22T22:24:58Z
---

PR #212, following stimming-pal2. Tom wants lighting fidelity and memory optimisation.

- [x] Add soft shadows, doorway spill, material highlights and reflective glass.
- [x] Keep detailed 3D near the camera and simplify distant floors.
- [x] Compare the same views, check walking and update the PR.

## Lighting pass

Seed 7, native 2000×1400 WebGPU. The original furnished tower adds 201.1 MiB above Lite. The new lighting on every floor adds 208.6 MiB above Lite. The CPU build takes 1807 ms, setup 4048 ms. Median ms/frame, forward / reverse order: 1200 mm 7.1 / 7.0, 250 mm 7.7 / 8.0, 71 mm 9.9 / 7.7. System load varied sharply across runs.

Checked the living room and its reflection from inside and the close exterior. The window uses Sonder's mirror. It captures the room once on entry. Outside, a ring of Lite panes stands in for other buildings.

## Summary of Changes

The bake uses 12 lamp samples, soft shadows and warm spill from lit openings. Wood, tile and metal catch highlights. All 923 rooms keep 3D furniture and their original floor plans. The camera keeps up to three bands of three detailed floors. Other floors use fewer lighting samples across the surfaces and simpler props. Drag uses the camera's start elevation. On release the nearest band rebuilds first, in short batches. A new drag cancels that work.

Each instance batch owns a small copy of its primitive. Three releases the instance attributes when that geometry leaves. With a shared primitive, each long jump left 42 more attributes. Eight jumps between two heights now return to the same count. The first synchronous version blocked for 311 to 339 ms after each jump. No long tasks in the final eight-jump run.

Seed 7, 2000×1400 WebGPU. Same cameras as the lighting pass. Each number is the median of 15 GPU-completed draws, forward / reverse order. Two runs:

| mm | 3D first | 3D repeat | Shader repeat | Flat repeat | Lite repeat |
| --- | --- | --- | --- | --- | --- |
| 1200 | 6.9 / 6.0 | 6.2 / 5.8 | 72.5 / 72.9 | 5.1 / 5.0 | 6.6 / 6.5 |
| 250 | 6.8 / 6.9 | 7.1 / 6.7 | 77.7 / 78.4 | 5.9 / 5.5 | 8.1 / 8.0 |
| 71 | 7.1 / 9.5 | 7.1 / 7.1 | 46.6 / 45.6 | 5.2 / 5.3 | 6.1 / 6.3 |

Both runs add 71.2 MiB above Lite at startup, down 66% from 208.6 MiB. CPU build 814 / 688 ms. Setup through the first tower frame 28979 / 1511 ms, including 27840 / 576 ms in compilation. Startup varies too much to promise a load time. Repeat: common setup 1484 ms / 282.5 MiB, shader +2954 ms / 2.1 MiB, flat bake +1271 ms / 54.6 MiB. These are incremental estimates for a single tower. The frame medians exclude building new bands during travel.

QA: WebGPU benchmark, mode switches, climbing, room changes and Escape. WebGL2 loaded the room and the camera moved 18 cm with ArrowUp. Checked 375×812, 812×375 and 1280×800. No console errors. Build, syntax, menu parse and diff checks passed. 104 tests passed, 8 existing TODOs. New coverage: door light, band eviction and return. Scoped type check: 45 diagnostics elsewhere, none in the spike.

NEXT: Tom to review the lighting, glass and detail transitions in PR #212.
