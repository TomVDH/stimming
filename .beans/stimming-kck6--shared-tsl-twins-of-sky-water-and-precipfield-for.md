---
# stimming-kck6
title: 'Shared: TSL twins of sky, water and precipfield for WebGPURenderer'
status: in-progress
type: task
priority: normal
created_at: 2026-12-19T09:21:09Z
updated_at: 2026-12-19T12:34:57Z
parent: stimming-46nv
---



Tom, 2026-12-19: 'Go w all', in answer to 'May the sky and ground session write the sky, water and rain as new shared WebGPU modules?'. shared/sky-tsl.ts, shared/water-tsl.ts, shared/precipfield-tsl.ts, in the style of shared/flare-tsl.ts. Sonder's WebGPU port (slice C) is the first user.
- [x] shared/sky-tsl.ts
- [x] shared/water-tsl.ts
- [ ] shared/precipfield-tsl.ts
- [x] Rows in shared/AGENTS.md and docs/standards/shared-fx.md

## Summary of Changes

Three TSL twins: sky-tsl.ts, water-tsl.ts, precipfield-tsl.ts. Each is checked in sonder/gpu/lab-env.html against its WebGL twin, on WebGPU and ?gl. Rows added to shared/AGENTS.md and docs/standards/shared-fx.md. Build entries added to tools/build.mjs.

2026-12-19: the TSL twin of three-post.ts is shared/three-post-tsl.ts (stimming-kf4e, Tom's yes).

Cause: WebGL reads the frame in the lens with texture(), which softens it where the lens offset jumps. textureLod() on that side gives a mean difference of 0.096 of 255 (was 1.71). The TSL twin reads level 0.
