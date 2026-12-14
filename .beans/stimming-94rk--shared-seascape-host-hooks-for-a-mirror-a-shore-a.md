---
# stimming-94rk
title: 'Shared seascape: host hooks for a mirror, a shore, a water level, host fog and raw output'
status: in-progress
type: task
priority: normal
created_at: 2026-12-14T00:41:33Z
updated_at: 2026-12-14T01:00:11Z
---

Tom, 2026-12-13 (via orchestrator): 'flare stack and albedo will receive the full new ocean now'. Albedo needs its city mirror, shore cut, quay level and height haze on the shared surface. Extend createSeaSurface and createSeascape with an optional host option; Flare stack and FX lab render the same with it absent.

- [x] ocean-surface.ts: host option (decl, uniforms, shore, mirror, fog, raw); VS keeps the mesh's y
- [x] seascape.ts: pass host through to every surface variant
- [x] FX lab Ocean card renders the same (Browser pane)
- [x] shared/AGENTS.md lines
