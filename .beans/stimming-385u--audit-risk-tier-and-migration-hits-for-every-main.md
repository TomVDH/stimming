---
# stimming-385u
title: 'Audit: risk tier and migration hits for every Main, Slate and Lab three.js toy'
status: completed
type: task
priority: high
tags:
    - lane:gemini
    - score:20
    - strand:r187
created_at: 2026-12-08T05:05:34Z
updated_at: 2026-12-08T05:21:55Z
parent: stimming-b8fm
---

Gemini read. Per toy: renderer, tier (T1 simple, T2 PBR or environment, T3 onBeforeCompile, ShaderChunk or S tier), the r171 to r187 migration items it hits, shared three modules it imports.

- [x] Brief
- [x] Run (the agy lane hit its quota; Claude ran it as a grep script, which is exact for counts)
- [x] Save the table in docs/plans/fx-one-audit.md
- [x] Create the per-toy beans from it

## Summary of Changes

84 toys (9 toys.json entries have no page). Tiers: T3 50, T2 16, T1 18; 10 WebGPU. 84 task beans under the four r187 features, tagged shelf, tier, lane, score; each blocked by @types/three (stimming-mk2z) and the shared kit beans for the modules it imports. Lanes: Claude 55 (T3 and WebGPU), Kimi A 13 (Main T1 and T2), Kimi B 16 (Slate and Lab T1 and T2).
