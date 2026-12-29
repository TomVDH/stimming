---
# stimming-cxyx
title: 'Shader bench: timed weather sequences in Sky and weather'
status: completed
type: task
priority: normal
created_at: 2026-12-28T10:05:36Z
updated_at: 2026-12-28T10:23:27Z
parent: stimming-sluc
---

Tom: go, following the weather expansion discussion. First pass: timed changes on the shared weather driver.
- [x] Add optional sequence controls and a code sample, with Manual and JSON preserved.
- [x] Connect the bench and East Van, check timing, pause, and defaults.


## Summary of Changes

- Conditions samples timed Storm and Fog stops. Sky and weather and East Van Dev use one set of rows, the same three sequence presets and portable JSON. Playback defaults to Off. The scene keeps its own rain, wetness history and Manual values. Wiring and the weather guide include code.
- During a fade the View samples its two reflection maps at 5 Hz and settles them at rest. WebGPU, 150 moving frames after adaptation, 1134 px wide: 34 ms median, 72.4 ms p95. Checked pause, the return to 16 + 8 fog samples at rest and WebGL2 looping. Bench: split and repeated paused hashes match. Both panels fit at 1280, 375 and 812 px.
- Build and both shared and bench scene TS checks passed. Repo plus East Van: 2337 passed, 0 failed, eight existing Sonder TODOs. Root tsc still finds 19 errors in four unrelated generated system files.
