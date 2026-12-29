---
# stimming-e4t2
title: 'Sonder: diagnose and reduce slow WebGPU frames in play'
status: completed
type: bug
priority: high
tags:
    - toy:sonder
created_at: 2026-12-22T07:27:17Z
updated_at: 2026-12-22T07:48:18Z
---

Tom reports severe slowness after the WebGPU performance pass. Related: stimming-guov.

- [x] Measure live frame pacing and isolate costs.
- [x] Fix the confirmed bottleneck within Sonder.
- [x] Compare the same views and check controls and tests.

Native WebGPU, High, 2050x1818, tower 0: work queued for up to 811 ms with 992 and 984 ms pauses over 28 animation callbacks at 250 mm. CPU submission about 3 ms. The watch only counts 3 s after input, has 4 s grace and ignores frames over 250 ms. High scales from device DPR at every step.

In the pane, High at 984x684 CSS, tower 0, the opening took the first fallback and 250 mm took the second. Native WebGPU capped at two submissions during play (60 Hz test clock while the unfocused desktop throttled rAF). Wheel, floor, turn and window pick responded. Local quality remained high.

Two matched 15-sample passes with GPU completion per draw, in reverse order for the second pass. Median ms at 1200 / 250 / 71 mm:
- High 1968x1368: 55.6 / 67.0 / 56.8 and 53.4 / 66.9 / 57.5.
- Old High last step 1377x957: 28.9 / 39.6 / 35.4 and 28.2 / 39.5 / 35.4.
- Corrected Low step 688x478: 10.0 / 17.9 / 16.9 and 10.1 / 17.4 / 16.1.

Fewer pixels trade sharpness for speed. These are draw times, not sustained display rates.

## Summary of Changes

Limit native WebGPU to two unfinished frames in play. Move the automatic render scale to shared/detail.js. Let Slow TV count, exclude planned Film waits, and reset on a Quality change. The existing scales apply after the shared pixel caps.

Both backends reached the live canvas without console errors. The High bench agreed on all five views at 1968x1368. 102 tests passed, 8 existing TODOs. Site type checks report errors in other files.

NEXT: stimming-guov, profile the full room shader at native resolution with Tom before a shared edit.
