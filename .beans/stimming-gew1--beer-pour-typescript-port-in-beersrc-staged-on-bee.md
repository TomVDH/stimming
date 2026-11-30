---
# stimming-gew1
title: 'Beer pour: TypeScript and WebGPU port in beer/src, staged on beer/next.html'
status: in-progress
type: task
priority: normal
created_at: 2026-11-30T03:44:42Z
updated_at: 2026-11-30T03:47:06Z
---

Tom, 2026-11-29: port Beer pour to a TypeScript toy the way Soup cauldron went, so it runs on Windows and other platforms. Follows the refactor bean stimming-d4j8 (a task, so it cannot be the parent). Plan: docs/plans/beer-ts.md.

- [x] Read the standards, beer and cauldron docs
- [ ] Plan in docs/plans/beer-ts.md; Tom says yes (plan written, waits for Tom)
- [ ] beer/next.html (noindex) and beer/tsconfig.json; a stub main.ts builds
- [ ] Port the pure modules: util, vessel, model (test passes on both), catalogue, info, sound
- [ ] Reference stills of today's page in docs/qa/beer-ts/
- [ ] Empty room on WebGPURenderer (three 0.186.1); WebGL2 on Firefox, ?gl, ?gpu
- [ ] Each look in TSL, one at a time, against its still, with Tom's verdict
- [ ] Split the glass wall trace into its own pass
- [ ] Split the beer ray march
- [ ] npm run check green; console clean
- [ ] Same look as index.html in the pane on WebGPU and ?gl
- [ ] Tom checks on Windows
- [ ] Tom decides the swap

Tom, 2026-11-29: "Use WebGPU too" (plan revised from 0.170 WebGL2 to 0.186.1 WebGPU with a WebGL2 fallback).
