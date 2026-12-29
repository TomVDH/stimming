---
# stimming-n7vr
title: 'Bread Machine: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:broodsnijder
created_at: 2026-12-07T05:56:09Z
updated_at: 2026-12-14T20:08:21Z
parent: stimming-3s8z
---


Tom (2026-12-06): "Yes, start them" (Broodsnijder, then Wind farm).

- [x] main and nine modules to broodsnijder/src/*.ts; old .js deleted
- [x] index.html loads ./dist/main.js; stale modulepreload lines out
- [x] tsconfig.json and src/README.md
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in broodsnijder
- [x] Docs that name the old files
- [x] Frame check, commit and push

## Report

Ported Bread Machine (`broodsnijder/`) to TypeScript in `broodsnijder/src/` (10 modules: `arrivals.ts`, `bag.ts`, `board.ts`, `film.ts`, `finishes.ts`, `loaf.ts`, `machine.ts`, `main.ts`, `review.ts`, `tray.ts`), deleted the 10 old `.js` files, updated `broodsnijder/index.html` to load `./dist/main.js` without the 8 moved modulepreload lines, and added `broodsnijder/tsconfig.json` and `broodsnijder/src/README.md`.

### Checks
- `toycmp.mjs`: `same 10 of 10`, `diff -ru` empty (0 logic differences, 0 guards).
- `npm run build`: built `broodsnijder/dist/main.js` (285.2kb); dynamic `import('./review.js')` is bundled inline (no dangling `review.js` reference).
- `npm run check`: 56 projects, 0 errors (`ok broodsnijder/tsconfig.json`).
- No `any`, no `let x!: T`, no `@ts-` comments, no guards in `broodsnijder/src/`.

### Casts (`as`) and non-null assertions (`!`)
- `arrivals.ts`, `film.ts`, `finishes.ts`: none.
- `bag.ts`: `!` on `canvas.getContext('2d')!` (L42, L61).
- `board.ts`: `!` on `canvas.getContext('2d')!` (L24 x3, L82).
- `machine.ts`: tuple-array literal annotations `as [...]` (L67, L136).
- `loaf.ts`:
  - `!`: `getContext('2d')!` (L265 x2, L343 x2); `L.scores!` (L379, guarded by `if (L.scores)` inside loop callback); `etx!` (L411 x2, inside `if (L.glow)` where `etx` is always created).
  - `as`: 11 heterogeneous tuple-array literal annotations `as [...]` (L365, L366, L380, L395, L411, L467, L479, L508, L518, L556, L570).
- `tray.ts`:
  - `as`: Three.js `BufferAttribute` / `TypedArray` boundary: `attributes.position as THREE.BufferAttribute` (L107, L122), `bp.array as Float32Array` (L107, L156, L166), `p.array as Float32Array` (L131, L139, L154, L183).
- `review.ts`:
  - `!`: static drawer DOM lookups and `heads` map lookups: `$(...)!` (L94 x5, L162 x2, L173, L189, L190, L191, L235), `heads.get(...)!` and sibling/child access (L119 x2, L131 x2), `btns[i].firstElementChild!` (L133), `off.firstElementChild!` (L166), `b.dataset.v!` (L188).
  - `as`: `e.target as Element` (L211, keydown event target boundary preserving HEAD's `e.target.closest?.(...)`); key-dispatch object literal `as Record<string, () => void>` (L213).
- `main.ts`:
  - Setup `null as unknown as T` initializers (preserves HEAD's `= null` initial values; populated in `build()`, `buildHook()`, `buildWorks()`, `buildFlock()`): L539 (3), L540 (10), L541 (21), L941 (2), L1019 (1), L1134 (1), L1374 (9).
  - Boundary `as` casts: `linFit(...) as Vec3` (L111, L1461, L1544; `shared/stim.d.ts` returns `number[]`); `qs.get('special') as string` (L243) and `qs.get('bread') as LoafKind` (L248); `trait` dynamic lookup `as never` inside overloaded `TraitFn` (L252); bar `onPick` `v as LoafKind` (L502 x2); hoisted function-property access `place as PlaceFn` (L1893 x3, L1896) and `step as StepFn` (L2111, L2118, L2127 x2, L2129 x2, L2155, L2156, L2158 x3, L3237); `.filter(Boolean) as string[]` (L3131, keeps HEAD's predicate); tuple-array literal annotations (L623, L2554, L2644).
  - `!`: DOM / canvas / Three.js: `document.getElementById('stage')!` (L108), `stage.querySelector('.fail')!` (L109), `getContext('2d')!` (L557, L1324, L1348, L1379, L1403, L1425), `cardEl.querySelector(...)!` (L807, L808, L809), `c.im.instanceColor!` (L1650), `backdrop.material.map!` (L2150). Narrowed/invariant state: `localStorage` `v!` (L156, L158), `qs.get('special')!` (L243), `works.bits` fields `b.to!`/`b.wait!`/`b.sp!` when `b.on` is 3 or 4 (L1081, L1083, L1084, L1085), `sh.streak!`/`sh.ground!` when `!ag && backdrop.visible` (L1543, L1544), `BREAD.gates!` when `BREAD.spongy` (L1892), `(place as PlaceFn).flat!` (L1896), `(step as StepFn).owed!` (L2129 x2), `group!` after `it = group?.items.find(...)` truthy check (L3166).

## Summary of Changes

- Gemini ported `main.js` and nine modules to `broodsnijder/src/`; Claude checked and committed.
- Check (Claude): toycmp 10 of 10 same; `npx tsc -p broodsnijder/tsconfig.json` 0 errors. The page loads `dist/main.js` (200) and reaches first frame; `?review` opens the drawer from the bundle; no script errors.
- `docs/toys/broodsnijder.md` and `docs/plans/broodsnijder.md` name `src/<name>.ts`.
- Nit, kept: `trait` in `src/main.ts` ends `as never` to fit its overloaded `TraitFn`; the stripped JS stays equal to HEAD.
