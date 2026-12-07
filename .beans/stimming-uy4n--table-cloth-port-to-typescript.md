---
# stimming-uy4n
title: 'Table cloth: port to TypeScript'
status: completed
type: task
priority: normal
created_at: 2026-12-07T04:03:29Z
updated_at: 2026-12-07T04:34:11Z
parent: stimming-3s8z
---

Tom, 2026-12-06: "ok go" on Table cloth and Spark. Kimi 1 ports it. Track B item 7 of docs/plans/ts-shared-fx.md, the port step only. Slate toy, seven JavaScript files. Standard: docs/standards/typescript.md.

- [x] Seven modules move to src/*.ts; index.html loads ./dist/main.js
- [x] Stale modulepreload lines for the moved files removed
- [x] tablecloth/tsconfig.json and src/README.md
- [x] The Files row of docs/toys/tablecloth.md names src/*.ts
- [x] npm run build and npm run check: 0 errors for the toy
- [x] Logic check (Claude): type-stripped src matches HEAD's files
- [x] Frame check in the in-app pane (Claude): first frame reached, 0 errors, 0 404s (pane hidden: no still)
- [x] Review (Gemini), then commit (Claude)

## Report

Ported seven modules to strict TypeScript. Fixed 551 initial strict errors with exported contracts and parameter types. No any. No definite-assignment markers.

Assertions and non-null markers:
- main.ts: DOM ! on #stage and two .fail lookups; index.html guarantees all three.
- main.ts: as const on the pointer-event tuple; gives addEventListener its literal event names.
- sim.ts: as Shard on the setup object; its six velocity fields are assigned immediately below before use.
- fire.ts: null as unknown as THREE.Material; FullScreenQuad JavaScript accepts the original null material, its declaration does not.
- scene.ts: envScene.children[0] as THREE.Mesh; the sphere Mesh is the only child, added above.\n- scene.ts: gtao as unknown as a three-argument render receiver; GTAO JavaScript accepts three arguments, its declaration requires five.

Impossible-path guards and narrowing:
- main.ts: S guards in nearHem, pointerdown, pointermove, render, and pagehide cover the original null before scene setup.
- scene.ts: envMesh is the sphere mesh created above; liquid kind is wine or tumbler wherever makeLiquid ran; the fixed setting contains one stick; its mesh owns a tip.
- sim.ts: TABLE.cy is assigned by shapes before sim evaluates; kindOf covers every fixed setting kind; sim.tick is set before contacts; gather sets SF.F before surfaceAt; kind !== shard narrows existing shard branches without filtering objects; planOf sets the map before reading; shatter is called only with breakAt; calm is set before the increment branch; reset, fuel, and cloth rest are set before resetTick.
- sound.ts: voices establishes kit.out before shot; every event with x also supplies y and z.
- ware.ts: cutlery geometries are assigned during setup before make; liquid sync is called only for bodies with liq.

Compare: toycmp reports same 2 of 7. diff -r shows main, scene, sim, sound, and ware differ only at the guards and equivalent narrowing listed above. fire and shapes match exactly.

Verification: npm run build passed and produced tablecloth/dist/main.js. npm run check reports 51 projects, 0 errors, including tablecloth. No errors outside Tablecloth.

Open: Claude logic and frame checks, Gemini review, Claude commit.

Fix 1: env sphere instanceof replaced by an as cast.



## Review: tablecloth

Clean strict port across all seven modules: 0 tsc errors, zero any, zero definite-assignment markers, identical import order and runtime exports vs HEAD.

Must-fix:
- docs/toys/tablecloth.md:79 (must-fix): prose still names `fire.js` (`Fire and smoke (`fire.js`, a K3 port...)`) after moving it to `src/fire.ts`. Update to `src/fire.ts` in the same commit (hard rule 9).

Nits:
- tablecloth/src/sim.ts:81-85,149,1033,1396 (nit): all four throws are unreachable at runtime (verified below), though `planOf` (line 1033) can avoid a throw with a local `let plan = plans.get(b); if (!plan) plans.set(b, plan = shardPlan(b.kind)); return plan;`, and line 1396 can avoid a throw with `(b.calm ?? 0) + 1`. Fine to keep as-is for the port step.
- tablecloth/src/shapes.ts:52-53 (nit): `FILL` and `RIM` are typed `Record<string, number>` instead of `Record<LiquidKind, number>` (harmless since every caller indexes them only on wine/tumbler bodies).

Verified checks:
- Throws (`sim.ts:82,149,1033,1396`): none can fire where HEAD ran on. `shapes.ts:17` sets `TABLE.cy` before `sim.ts` evaluates; `kindOf` covers all 6 `PieceKind` values in `SETTING`; `planOf` sets the map entry right before `plans.get`; `settleTest` always sets `b.calm = 0` on the first pass when `!b.snap` is true, never clears `b.calm`, and sets `b.snap = null` on sleep so re-waking re-initialises `b.calm`.
- Casts and `!`: none hide a mismatch. `main.ts:53,61,237` (`!` on `#stage` and `.fail`, guaranteed by `index.html:61-62`); `main.ts:120` (`as const`); `scene.ts:108` (`envScene.children[0] as THREE.Mesh`, sole child added at line 104); `scene.ts:540` (`gtao.render` 3-arg call vs `@types/three` `Pass.render` 5-arg declaration); `fire.ts:326` (`FullScreenQuad(null)` vs `material?: Material`); `sim.ts:1055` (`as Shard`, all six velocity fields are assigned on lines 1059-1062 before `s` is read or pushed, and `L` entries are 4-tuples).
- Untraced guards:
  - `scene.ts:676` (`if (!st) return;`): unreachable; `sim.bodies` is built once from `SETTING` (`shapes.ts:80` is `stick`) and entries are never removed.
  - `scene.ts:678` (`if (!sg.tip) return;`): unreachable; `pieces` maps 1-to-1 from `sim.bodies` via `ware.make`, and `ware.ts:172-175` always creates `tip` for `stick`.
  - `ware.ts:177,180` (knife/fork `break` guards): unreachable; `ware.ts:120-122` assigns `G.knifeHandle`, `G.knifeBlade`, and `G.fork` synchronously inside `makeTableware()` before returning `make`.
  - `sound.ts:242` (`e.x != null && e.y != null && e.z != null`): checked all 20 `events.push` sites in `sim.ts`; every event provides all three of `x, y, z` or none of them, so this is equivalent to HEAD's `e.x != null`.
  - Other guards (`main.ts` `S`, `sound.ts:205` `!kit.out`, `sim.ts:759,822,976,986,1038,1450`, `scene.ts:454`, `ware.ts:269`): all verified unreachable or identical to HEAD.
- `tablecloth/index.html`: diff only swaps `./main.js` for `./dist/main.js` and removes the five stale modulepreload links (`shapes.js`, `sim.js`, `scene.js`, `ware.js`, `sound.js`); importmap and remaining preloads untouched.
- `tablecloth/tsconfig.json`: exact copy of `fakecash/tsconfig.json`; `tsc -p tablecloth/tsconfig.json --noEmit` reports 0 errors.
- `tablecloth/src/README.md`: accurate module table, build path, dev URL and check command.
- `docs/toys/tablecloth.md`: Files row (line 68) accurately names all seven `src/*.ts` files; line 79 flagged above.

## Summary of Changes

- Seven modules moved to tablecloth/src/*.ts under strict; index.html loads ./dist/main.js; five stale modulepreload lines removed; tsconfig.json and src/README.md added; docs/toys/tablecloth.md names src/*.ts.
- Logic check: fire and shapes match HEAD; the other five differ only by guards and four throws on paths that cannot happen. Fix 1 replaced an instanceof filter with an as cast.
- Frame check: first frame, 0 errors, 0 404s (pane hidden, no still).
- Gemini review: one must-fix (the fire.js name at doc line 79), fixed by Claude; nits (planOf and calm throws, FILL and RIM key types) go to a later step.
