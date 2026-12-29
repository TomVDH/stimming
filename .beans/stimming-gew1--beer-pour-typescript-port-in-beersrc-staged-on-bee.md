---
# stimming-gew1
title: 'Beer pour: TypeScript and WebGPU port in beer/src, staged on beer/next.html'
status: in-progress
type: task
priority: normal
tags:
    - toy:beer
created_at: 2026-11-30T03:44:42Z
updated_at: 2026-12-14T20:07:23Z
---


Tom, 2026-11-29: port Beer pour to a TypeScript toy the way Soup cauldron went, so it runs on Windows and other platforms. Follows the refactor bean stimming-d4j8 (a task, so it cannot be the parent). Plan: docs/plans/beer-ts.md.

- [x] Read the standards, beer and cauldron docs
- [x] Plan in docs/plans/beer-ts.md; Tom says yes (2026-11-29: "Use WebGPU too", then "Yes, start")
- [x] beer/next.html (noindex) and beer/tsconfig.json; main.ts builds
- [x] Port the pure modules: util, vessel, model (test passes on both), glass outlines
- [ ] Port info and sound (catalogue stays generated JS)
- [x] Reference: QA sheets r68 to r86 and today's page live in a second pane tab (no capture sink: no server)
- [x] Empty room on WebGPURenderer (three 0.186.1); WebGL2 on Firefox, ?gl, ?gpu: room, blur, grade; same place as today on WebGPU and ?gl; no bloom yet
- [ ] Tom checks the empty room on Windows
- [ ] Each look in TSL, one at a time, against its still, with Tom's verdict
  - [ ] Room and lamp (no bloom yet)
  - [x] Table: oak PBR, lamp falloff, foot shade, bar edge, depth of field (Tom: "Yes, port bottle")
  - [x] Bottle at rest: brown glass, beer inside, the five labels, painted cap (Tom: "Yes, port glass")
  - [x] Glass: shell, foot, far wall, bar reflections; the wall trace as its own pass (Tom: "Yes, port prints")
  - [x] Prints and lacing: ink, full colour, metal badge, rim band, lacing rings (Tom: "Yes, port wet glass")
  - [x] Wet glass: the pane as its own pass; bend, fog, drops, glints (Tom: "Yes, port beer")
  - [x] Beer body: march pass and shade; hand-set level (Tom: "Yes, port head")
  - [x] Head: shape, bubble faces, K3 lamp light, foot (branch-scope bug fixed; about 11% darker than today's at the same pose; Tom: "Yes, port fizz")
  - [x] Fizz: five kinds as instanced sprites, stencil inside the glass (Tom: "Yes, stream and plume")
  - [x] Stream and plume: solver passes, card, etched column; stream tube (Tom: "Bloom, then the pour")
  - [x] Bloom: three's BloomNode, strength 0.13, radius 0.5, threshold 1.4, input capped at 3
- [x] Port the pour: model wiring, levels, bottle lift and tip, jet, cap game, sip, swirl, tap, keys (sound: today's sound.js as it is)
- [x] Port info, Dev rows, the Kwak stand, the frame recorder, the slow-frame step (info.js and sound.js stay JS bridges)
- [x] Split the glass wall trace into its own pass (scene/trace.ts; loop ends as uniforms)
- [x] Split the beer ray march (scene/beer.ts: march pass into two float targets)
- [ ] npm run check green; console clean
- [ ] Same look as index.html in the pane on WebGPU and ?gl (2026-11-30: Duvel full glass matches on both; the head is still about 11% darker; idle sleep and reduced motion unchecked)
- [ ] Tom checks on Windows
- [x] Tom decides the swap (2026-11-30: "this is now beta", "Swap and mark beta"; index.html is the TypeScript build, legacy.html the Classic)

Tom, 2026-11-29: "Use WebGPU too" (plan revised from 0.170 WebGL2 to 0.186.1 WebGPU with a WebGL2 fallback).
