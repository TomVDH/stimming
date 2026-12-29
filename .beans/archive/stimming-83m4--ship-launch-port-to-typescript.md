---
# stimming-83m4
title: 'Ship launch: port to TypeScript'
status: completed
type: task
priority: normal
tags:
    - toy:shiplaunch
created_at: 2026-12-07T00:40:48Z
updated_at: 2026-12-14T20:07:37Z
parent: stimming-3s8z
---


Tom, 2026-12-06: the next port for the crew (Kimi 1). Track B item 1 of docs/plans/ts-shared-fx.md, the port step only. Standard: docs/standards/typescript.md.

- [x] The inline module script moves to src/main.ts; index.html loads ./dist/main.js
- [x] launch/tsconfig.json
- [x] npm run build and npm run check: 0 errors for the toy
- [x] The ports.md row
- [x] Logic check (Claude): type-stripped src matches HEAD's inline script
- [x] Frame check in the in-app pane (Claude)
- [x] Review (Gemini), then commit (Claude)

## Report

- Source: one module, launch/src/main.ts. Strict errors fixed: 271 to 0. No explicit any.
- Definite-assignment markers: markReady is assigned by the Promise constructor; renderer is assigned once in the initial setup try block.
- DOM non-null assertions: #stage, .fail and .cue are guaranteed by launch/index.html. No other ! assertions.
- Casts: localStorage reads and the rocket choice cast to string or RocketKind at their input boundaries. Two mapped colour arrays cast to Vec3 for Vector3.set. Shore children cast to Mesh for the existing disposal path. PlaneGeometry casts to InstancedBufferGeometry for the two existing geometry copies. LIGHT casts through unknown to the shared JavaScript helper's inferred null light type; layers casts to never[] for its inferred empty-array default. ROCKETS casts to its three-key record. fluidQuad keeps its original null material through a Material cast. The new flight object casts to Flight because its timeline is attached on the next statement. Two GSAP null callback-parameter lists cast through unknown to unknown[]. The initial bird array casts to Bird[] because launch seeds the remaining fields. Seven kit.out uses cast to AudioNode because a live audio context has created the output. The sleep query casts from its URL boundary. The lost-pointer listener casts to EventListener, and the keyboard target casts to HTMLElement.
- Impossible-path guards: endFlight returns without an active flight, but it runs only from an active flight's done state. soundBed returns without bed, but marsh creates it or finds it present. The DOF pass returns without sceneRT, but makeSceneRT runs before the composer can render.
- Logic comparison after esbuild type stripping: only the five required shared paths and those three guards differ from HEAD. fetch('thrust.mp3') is unchanged. Importmap and modulepreloads are unchanged.
- Verification: npm run build passed. npm run check reports ok launch/tsconfig.json and 0 Launch errors. Outside Launch: shared/edgecity/models.js:201 TS2322 and 518 errors in the separate fireworks port. Both left untouched. git diff --check passed.
- Open: logic and frame checks (Claude), review (Gemini), then commit (Claude). Bean remains in progress.

## Summary of Changes

- launch/src/main.ts holds the inline module script, typed under strict; index.html loads ./dist/main.js.
- Logic check: type-stripped src matches HEAD except three guards on paths that cannot happen (endFlight, soundBed, the DOF pass).
- Frame check: 0 console errors, 0 404s; a launch draws flame, mirror and reeds.
- Gemini review (stimming-cqe4, Review: launch): no must-fix; the cast nits go to the split step.
