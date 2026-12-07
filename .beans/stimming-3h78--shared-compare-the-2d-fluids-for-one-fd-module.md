---
# stimming-3h78
title: 'Shared: compare the 2D fluids for one fd module'
status: in-progress
type: spike
priority: normal
created_at: 2026-12-07T00:06:56Z
updated_at: 2026-12-07T00:35:01Z
parent: stimming-3s8z
---

Tom, 2026-12-06: read-only compare for Gemini (crew tmux, pane gemini). Track A item 3 of docs/plans/ts-shared-fx.md; Phase 4 of docs/plans/shared-modules.md.

- [x] Compare flarestack/src/sea/foamfluid.ts and the K5 fluid in oilslick/src/main.ts (main shelf; Salmon run is Lab, out: Tom, 2026-12-06)
- [x] List the other main shelf and Slate toys with a 2D grid fluid
- [x] Write docs/plans/fluid2d.md: differences, a module API, the same-frame proof per toy
- [ ] Review the Kimi diffs when Claude asks

## Report

- Wrote `docs/plans/fluid2d.md` (status: draft, waits for Tom; bean: stimming-3h78).
- Compared `flarestack/src/sea/foamfluid.ts` and the K5 fluid in `oilslick/src/main.ts` pass by pass: zero passes match word for word; divergence, pressure, and gradient are near copies; advect, curl, vorticity, splat, and dissipation differ.
- Found 7 other main-shelf and Slate 2D grid fluid candidates: `marble/index.html`, `windtunnel/index.html`, `schlieren/index.html`, `launch/index.html`, `beer/src/scene/plume.ts`, `cauldron/src/sim/fluid.ts`, and `jethover/heat2d.js`.
- Proposed strict TypeScript API for `shared/fluid2d.ts` (`fd` GLSL prefix, pure GLSL kernels, raw WebGL2 runner on `shared/gl.js`, three.js runner with classes passed in) and recommended `oilslick/src/main.ts` as first adopter before `flarestack/src/sea/foamfluid.ts`.
- Documented deterministic same-frame proofs (self-determinism check, RGBA8 canvas + FBO readback hashes) and half-float / WebGL2 vs three.js risks.


## Review

### Review 1: docs/inventory-stack.md (stimming-url8)

- docs/inventory-stack.md:3, audit date says 2026-12-06, docs/inventory-stack.json has "date": "2026-12-07"
- docs/inventory-stack.md:31, font size says 243 KB (not in docs/inventory-stack.json), the 6 .woff2 files in shell.files total 198 KB (199 KB with fonts.css)
- docs/inventory-stack.md:48, Fruit says 1.2 MB (mid-port) in Own and First open (status story unsupported by JSON), right value is 1.2 MB
- docs/inventory-stack.md:65, font share says 30 percent (computed from stale 243 KB), actual shell fonts (199 KB) are 24 percent of the 817 KB shell (28 percent of the 700 KB proposal)
- docs/inventory-stack.md:97, Others three.js addons says 1 to 11 each, totals.addons has postprocessing/Pass at 12 so right value is 1 to 12 each (or list postprocessing/Pass at 12 and keep 1 to 4 each)
- docs/inventory-stack.md:110, WEBGL_debug_renderer_info note singles out Pool as reading the GPU name (unsupported by JSON; tornado/bench.js and gasgiant/bench.js also read UNMASKED_RENDERER_WEBGL), state that all three read it or drop the Pool-only claim
- docs/inventory-stack.md:167, pointer.js gap count says 104, docs/inventory-stack.json totals.gaps has 105
- docs/inventory-stack.md:168, noise.js gap count says 89, docs/inventory-stack.json totals.gaps has 90
- docs/inventory-stack.md:169, Dispose kit gap count says 71, docs/inventory-stack.json totals.gaps has 72


## Review 2

### Review 2: Fruit slice TypeScript port (stimming-stbf)

- fruit/src/main.ts:155-159, 12 non-DOM definite-assignment `!` assertions (`renderer`..`sky`) violate docs/standards/typescript.md and change their pre-setup/failure value from `null` to `undefined` (exposed via `globalThis.__fruit`), initialize as `T | null = null` (or one nullable scene context object) and narrow at entry points
- fruit/src/main.ts:312, replaced HEAD duck-typing `o.isMesh` with `o instanceof THREE.Mesh` and added non-boundary cast `(o.material as THREE.Material)`, use a type predicate on `isMesh` and narrow `o.material instanceof THREE.Material` (or handle `Material | Material[]`)
- fruit/src/main.ts:992-1010, replaced HEAD duck-typing (`isInstancedMesh`, `isMesh`, `material?.uniforms?.uLen`) with `instanceof` checks and added non-boundary cast `(n.material as THREE.ShaderMaterial)` at line 999, use type predicates on three.js flags or narrow `n.material instanceof THREE.ShaderMaterial` to drop the cast
- fruit/src/main.ts:1055, replaced `if (o.material)` with `if ('material' in o) (o.material as THREE.Material).dispose()` (non-boundary `as` cast and throws if `material` is null or undefined), narrow with `if (o instanceof THREE.Mesh && o.material instanceof THREE.Material)` (or check truthy `Material` in a helper)
- fruit/src/sound.ts:5-8, copies a local `interface AudioKit` instead of using `shared/stim.js` types (breaks docs/standards/typescript.md), replace with `import type { audioKit } from '../../shared/stim.js'; type AudioKit = ReturnType<typeof audioKit>;`
- docs/toys/fruit.md:3, states `Lab toy.` while `toys.json` puts `fruit` on the main shelf (`sub: null`, number 78, tier A), update to main shelf
- docs/toys/fruit.md:61, Stones row lists only `src/main.ts`, `src/peach.ts`, `src/rambutan.ts` and omits ejectable mango and avocado stones in `src/harvest.ts:60`, add `src/harvest.ts` (mango, avocado)
- docs/toys/fruit.md:70, Bits row omits papaya seeds defined in `src/harvest.ts:150`, add papaya seeds to the list
- docs/toys/fruit.md:88, states `Fruitsnee is a draft` while `toys.json` already ships `nl: Fruitsnee`, remove the stale note
