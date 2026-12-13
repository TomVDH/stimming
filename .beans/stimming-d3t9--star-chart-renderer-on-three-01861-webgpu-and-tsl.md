---
# stimming-d3t9
title: 'Star Chart: renderer on three 0.186.1 WebGPU and TSL, with a WebGL2 fallback'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-13T11:30:03Z
updated_at: 2026-12-13T11:30:14Z
parent: stimming-f492
blocking:
    - stimming-ob15
---

Tom, 2026-12-13: 'Migrate Star Chart' and yes to a shared backend helper.
Stage 2 and 3 of the migration (thread: migrate Star Chart). Stage 1, the catalog kit, is done (stimming-6ym9, stimming-w6ua).

- [x] shared/backend.ts: backend choice, start deadline, start helper, WebGPU probe (strict TS, built to .js)
- [ ] Price and order the passes: render.ts holds about 3,800 GLSL lines (FINAL 1,413, SKY 778, HOLE 471, VOL 265); fluid.ts 8 programs
- [ ] Renderer shell on WebGPURenderer; each pass checked against today's frame on both backends
- [ ] Tom looks per pass; PR to main
