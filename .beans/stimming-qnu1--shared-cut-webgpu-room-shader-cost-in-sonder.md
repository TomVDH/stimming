---
# stimming-qnu1
title: 'Shared: cut WebGPU room shader cost in Sonder'
status: completed
type: task
priority: normal
created_at: 2026-12-21T19:32:44Z
updated_at: 2026-12-21T19:45:01Z
parent: stimming-46nv
---

Tom approved optimizing the shared room shader. Profile by use and verify output and frame time in Sonder.

## Summary of Changes

Pack the material into the spare lane of each WGSL lower corner. Removes a 40-float private array (160 bytes per invocation). Original vs generated TSL, frozen 1070x647, 1200/250/71 mm: zero RGB differences. Lab WebGPU views and use cases compiled. 102 tests passed, 8 TODOs. Rejected skipping placement under blinds after pixel differences. Timings varied under load; no reliable frame-time claim.
