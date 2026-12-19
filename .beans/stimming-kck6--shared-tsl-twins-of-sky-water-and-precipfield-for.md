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

<<<<<<< HEAD
2026-12-19: the TSL twin of three-post.ts is shared/three-post-tsl.ts (stimming-kf4e, Tom's yes).
||||||| 78a3895f3
=======
## Wet pane (Tom, 2026-12-19: rain and window pane drops 1:1)

- [x] shared/wetglass-tsl.ts, sonder/gpu/pane.js, lab-pane.html
- [ ] Lens pixels at drops and mist differ from WebGL; find the cause
- [ ] sonder/gpu/main.js calls the pane (lead)

Targets (mist, wet, film) match WebGL. Clear glass and film: 0.03 of 255. Drop and mist pixels: 7 to 8 of 255. wetglass-sim.ts is unchanged; no hook was needed.
>>>>>>> claude/sonder-gpu-env-05965a
