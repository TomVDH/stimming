---
# stimming-ap5u
title: 'Night viaduct: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:viaduct
created_at: 2026-12-07T06:19:50Z
updated_at: 2026-12-14T20:11:05Z
parent: stimming-3s8z
---


Tom (2026-12-06): "ok" (Scope, then Viaduct).

- [x] Inline module to viaduct/src/main.ts; pass, port, train to viaduct/src/*.ts; old .js deleted
- [x] index.html loads ./dist/main.js; tsconfig.json and src/README.md; protos/ stays as it is
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in viaduct
- [x] Docs, frame check, commit and push

## Report

Ported Night viaduct (`viaduct/`) to TypeScript in `viaduct/src/`:
- Moved inline `<script type="module">` from `viaduct/index.html` to `viaduct/src/main.ts`, updated shared imports from `../shared/` to `../../shared/`, kept `import("./pass.js")`, `import("./port.js")`, and `href="protos/"` word for word, and replaced the inline script with `<script type="module" src="./dist/main.js"></script>`.
- Moved `pass.js`, `port.js`, and `train.js` to `viaduct/src/{pass,port,train}.ts` and deleted the old `.js` files.
- Added `viaduct/tsconfig.json` (copy of `window/tsconfig.json`) and `viaduct/src/README.md`. Left `viaduct/protos/` untouched.

### Checks
- `inlinecmp.mjs` (`viaduct/src/main.ts` vs `HEAD:viaduct/index.html`): `SAME 530 lines`, empty `diff -u`.
- `toycmp.mjs` (`viaduct/src/*.ts` vs `HEAD:viaduct/*.js`): `same 3 of 4 differ: main(new)`, empty `diff -ru` on `pass.js`, `port.js`, `train.js`.
- `npm run build`: built `viaduct/dist/main.js` (157.1kb), `node --check` passes, `pass.ts`/`port.ts`/`train.ts` bundled inline, `../../shared/` imports and `href="protos/"` preserved.
- `npm run check`: `ok viaduct/tsconfig.json` (59 projects, 0 errors).

### Guards, `any`, `!:`, `as`, and `!`
- Guards added: none (0).
- `any` / `@ts-` directives: none (0).

#### `viaduct/src/main.ts`
- `let x!: T` (1):
  - L75 `let markReady!: () => void`: setup value assigned synchronously on L76 inside `new Promise<void>`.
- `!` non-null assertions (24):
  - L72 `document.getElementById('stage')!`: `#stage` element is always present in `viaduct/index.html`.
  - L228-230 `composer!`, `grade!`, L237 `orbPass!`, `composer!`, L357 `grade!`, L361-363 `bloomPass!` (6 uses): post-processing passes initialized to `null` as in HEAD and always created in `chain(cur)` before `resize`, `draw`, or `postKnobs` runs when `cur` is set.
  - L242 `+new URLSearchParams(location.search).get('sleep')!`: preserves HEAD unary `+` coercion (`+null === 0` falls back to `60000`).
  - L280, L377-378 `cur!`: `watch` runs only from `loop` when `cur?.update` is truthy; `tuneScene` runs right after `cur = next`.
  - L348 `ui.action('add')!`, L433, L440 `ui.choice!`: declared in the `initPage` bar spec at L61-71.
  - L387 `el.querySelector('.body')!`, L414 `body.querySelector('details:last-of-type')!`: created in `el.innerHTML` / the preceding loop block.
  - L420 `t.def!`, `t.sync!`: every knob has `def` set at creation and `sync` attached in the loop above before the panel is clickable.
  - L432 `first!` (2 uses): preserves HEAD `SCENES[first] ? first : 'port'` lookup (`SCENES[null]` is `undefined`).
- `as` casts (22):
  - L86, L444 `stage.querySelector('.fail') as HTMLElement`: DOM boundary for `.fail` fallback paragraph in `index.html`.
  - L369 `'color' as const`: narrows literal in `postKnobs` color entry.
  - L401, L404 `t.get() as string`: inside `t.type === 'color'` branch where `get()` returns a hex string.
  - L406, L407, L412 `as unknown as string` (10 uses): DOM boundary assigning numeric knob values (`min`, `max`, `step`, `t.get()`, `+(+t.get()).toFixed(5)`) to `HTMLInputElement` string properties without adding `String(...)`.
  - L418, L428, L438, L441 `e.target as Element`: DOM event target boundary for `.closest(...)` / `.closest?.(...)`.
  - L439 `{ Digit1: 'pass', Digit2: 'port' } as Record<string, string>`: key-code lookup table indexed by `e.code`.

#### `viaduct/src/pass.ts`
- `let x!: T`: none (0).
- `!` non-null assertions (2):
  - L543 `mergeGeometries(castParts)!`, L544 `mergeGeometries(steelParts)!`: called only when the geometry arrays are non-empty and compatible.
- `as` casts (9):
  - L333 `c.map(v => v * k) as Vec3`: `Array.prototype.map` widens 3-tuple to `number[]`.
  - L910, L1012, L1100-1101 `o as THREE.Mesh` (4 uses) and `[] as THREE.Material[]` (3 uses): Three.js `traverse` callback gives `Object3D`; preserves HEAD `[].concat(o.material || [])` and `o.geometry?.dispose()` with no new `instanceof` filters.
  - L1145 `[['w', 'Lens (wide)'], ['p', 'Lens (portrait)']] as ['w' | 'p', string][]`: narrows camera orientation tuple array for `CAM[o]`.

#### `viaduct/src/port.ts`
- `let x!: T`: none (0).
- `!` non-null assertions (7):
  - L363 `cv.getContext('2d')!`: 2D canvas context on a fresh `<canvas>`.
  - L1168-1172 `mergeGeometries(...)!` (5 uses): called only when each non-empty array holds compatible geometries.
  - L1689 `chase.fov!`: read in `bake()` only when `chase.mode && !chase.fresh`, after `updateChase()` has assigned `chase.fov`.
- `as` casts (17):
  - L658 `...toArray() as Vec3`: `Vector3.toArray()` returns `number[]`; preserves spread into `setXYZ`.
  - L699 `c.map(v => v * k) as Vec3`: `Array.prototype.map` widens 3-tuple to `number[]`.
  - L1211 `new Reflector(...) as SeaReflector`: `@types/three` types `Reflector.material` as `Material | Material[]`, whereas `Reflector` always uses a `ShaderMaterial` with `uniforms`.
  - L1437, L1670, L1923, L1926-1927 `o as THREE.Mesh` (5 uses, including `THREE.Mesh<THREE.BufferGeometry, THREE.Material>` on L1923), `[] as THREE.Material[]` (3 uses), `m as THREE.ShaderMaterial` (L1927), `m as THREE.MeshBasicMaterial` (L1927): Three.js `traverse` boundary preserving HEAD disposal and blending tweaks with no new `instanceof` filters.
  - L1661 `mirror as (this: THREE.Object3D, renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) => void`: Three.js `Reflector.onBeforeRender` only uses the first 3 arguments (not all 6 of `Object3D.onBeforeRender`).
  - L1820 `['x', 'y', 'z'] as const`: narrows vector axis keys for `cur[a]`, `vel[a]`, `goal[a]`.
  - L1985 `[['w', 'Camera (wide)'], ['p', 'Camera (portrait)']] as ['w' | 'p', string][]`: narrows camera orientation tuple array for `CAM[o]`.

#### `viaduct/src/train.ts`
- `let x!: T`: none (0).
- `as` casts: none (0).
- `!` non-null assertions (2):
  - L86 `mergeGeometries(bits)!`: `bits` is always populated for every vehicle kind.
  - L96 `cache.get(key)!`: populated on the immediately preceding line if absent.

## Summary of Changes

- Gemini moved the inline module and pass, port, train to `viaduct/src/`; Claude checked and committed. `protos/` stays as it was.
- Check (Claude): inlinecmp 530 lines same; toycmp 3 of 3 modules same; `npx tsc -p viaduct/tsconfig.json` 0 errors. Both scenes load from the bundle and draw (Pass 1201, Port 2618 draw calls in 1.5 s); no script errors.
- `docs/plans/shared-shaders.md` names `viaduct/src/`. `docs/plans/viaduct-pass-snowbound-plan.md` is a done plan; its paths stay as dated record.
