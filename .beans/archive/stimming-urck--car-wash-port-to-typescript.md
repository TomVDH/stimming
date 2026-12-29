---
# stimming-urck
title: 'Car wash: port to TypeScript'
status: completed
type: task
priority: normal
tags:
    - toy:carwash
created_at: 2026-12-07T02:55:06Z
updated_at: 2026-12-14T20:07:40Z
parent: stimming-3s8z
---


Tom picked Car wash for its TypeScript port (2026-12-06). The inline module script in carwash/index.html moves to strict TypeScript in carwash/src/, bundled to carwash/dist/main.js. No look, sound or behaviour change. Model: Train Ride (be335c34).

- [x] Reference: old shader sources and stills
- [x] Stage A: script to src/main.ts, tsconfig, 0 strict errors
- [x] Stage A proof: same shader sources, same frame
- [x] Stage B: split by part, src/README.md
- [x] Stage B proof: same shader sources, same frame, clean console
- [x] Toy doc updated

## Summary of Changes

- The inline script (3760 lines) is now 31 strict TypeScript modules in `carwash/src/`, chained in load order; `index.html` loads `dist/main.js`.
- `state.ts` holds the 12 values that more than one module writes. `SCENE_FS` is six parts joined in the old order.
- 573 strict errors fixed with types; no `any`. `!` only on DOM lookups; `as` only at WebGL and DOM boundaries.
- Proof in a probe tab: 2330 frames of WebGL call hashes, every shader source and nine stills match the old page byte for byte, for the single file and for the split. Console clean.
- `src/README.md` maps the modules. `docs/toys/carwash.md`: Files, Renderer note, the proof, `VIEW` and `LOOK` now in `src/bar.ts`.
