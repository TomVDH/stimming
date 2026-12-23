---
# stimming-azwb
title: 'Three vs ours: inventory against the r187 source, and our copies per pair'
status: todo
type: task
priority: high
tags:
    - lane:gemini
    - lane:kimi-b
    - score:25
    - strand:vs
created_at: 2026-12-08T05:05:36Z
updated_at: 2026-12-08T05:26:48Z
parent: stimming-lbzd
blocked_by:
    - stimming-63d0
---

Gemini read for the r187 nodes, Kimi B read for our copies. Pairs: bloom, depth of field, colour fringe, height fog, lamp Kelvin, AO, film blend and shutter, tone curves, lens flare, sky, water and mirrors, sun shadows, volumes. New: SSGI, screen-space shadows, TRAA, HDR output, retroreflection, EON diffuse.

- [x] Confirm each r187 node exists
- [ ] List each copy of ours, per pair
- [ ] One task per pair


## Lane note, 2026-12-07

Kimi B started it in three parts; the Kimi 5-hour quota ran out mid-run (HTTP 429). Restart when the window resets. agy Gemini is out of quota until about 2026-12-13.

## Report, 2026-12-23

Report: https://claude.ai/artifact/9YCozQomoAJeMFCBfKigAk (three.js section; copy lists in the second tab). Every r187 node on the list was checked against the 0.186.1 and 0.187.0 npm packages. The copy lists come from a name-pattern search, so their box stays open. Follow-up tasks are proposed in the report, not created. `Color.setKelvin()` in `docs/plans/fx-one.md` is really `setKelvin()` in `examples/jsm/utils/ColorUtils.js`, and Dépanneur already runs SSGI and TRAA.
