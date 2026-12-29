---
# stimming-2e1i
title: 'Wrecking ball: port to TypeScript'
status: completed
type: task
priority: normal
tags:
    - toy:wreckingball
created_at: 2026-12-07T02:28:31Z
updated_at: 2026-12-14T20:07:09Z
parent: stimming-3s8z
---


Tom, 2026-12-06: "Yes, Wrecking ball". Gemini ports it. Track B item 8 of docs/plans/ts-shared-fx.md, the port step only. Slate toy, five JavaScript files. Standard: docs/standards/typescript.md.

- [x] main.js, scene.js, sim.js, sound.js and dust.js move to src/*.ts; index.html loads ./dist/main.js
- [x] Stale modulepreload lines for the moved files removed
- [x] wreckingball/tsconfig.json and src/README.md
- [x] npm run build and npm run check: 0 errors for the toy
- [x] Logic check (Claude): type-stripped src matches HEAD's files
- [x] Frame check in the in-app pane (Claude): first frame, 0 errors, 0 404s
- [x] Swing check: skipped (Tom, 2026-12-06: "Skip the swing check")
- [x] Review and commit (Claude)



## Report

### Files in `wreckingball/src/`
- 5 TypeScript modules (`main.ts`, `scene.ts`, `sim.ts`, `sound.ts`, `dust.ts`) plus `README.md`.
- Deleted the 5 old JS files (`wreckingball/{main,scene,sim,sound,dust}.js`), updated `wreckingball/index.html` to load `./dist/main.js` and removed the 4 stale `modulepreload` lines (`./sim.js`, `./scene.js`, `./dust.js`, `./sound.js`), added `wreckingball/tsconfig.json` as a copy of `fruit/tsconfig.json`.
- No asset URLs loaded by any of the five modules.

### Strict errors fixed
- `npx tsc -p wreckingball/tsconfig.json --noEmit`: 0 errors (`strict: true`, zero `any`, zero `instanceof`).
- Defined discriminated union `SimEvent` and interfaces `WallDim`, `BallDim`, `Spot`, `Fly`, `Brick`, `Ball`, `Rebuild`, `Sim` in `sim.ts`, `Puff` and `DustOptions` in `dust.ts`, `SceneOptions` and `ResizeOptions` in `scene.ts`, `AudioKit`, `SoundBank`, and `Voices` in `sound.ts`, and `Scene` in `main.ts`.

### Definite-assignment markers (`!:`)
- None.

### Non-null assertions (`!`)
- `wreckingball/src/main.ts:52`: `document.getElementById('stage')!` (guaranteed by `#stage` in `wreckingball/index.html`).
- `wreckingball/src/main.ts:60`: `stage.querySelector<HTMLElement>('.fail')!` (guaranteed by `.fail` inside `#stage` in `wreckingball/index.html`).
- `wreckingball/src/main.ts:204`: `stage.querySelector<HTMLElement>('.fail')!` (guaranteed by `.fail` inside `#stage` in `wreckingball/index.html`).

### Type assertions (`as`)
- `wreckingball/src/sim.ts:59`: `} as WallDim;` (`W.len` and `W.top` are attached on the next two lines during setup).
- `wreckingball/src/sim.ts:67`: `} as BallDim;` (`BALL.rest` is attached on the next line during setup).
- Const tuple inference (`as const`, not casts): `wreckingball/src/dust.ts:41` (`[[va, 0], [vb, 1]] as const`) and `wreckingball/src/main.ts:109` (`(['pointerup', 'pointercancel', 'lostpointercapture'] as const)`).

### Guards (11 checks across 10 `toycmp` hunks; every guarded path is unreachable)
- `wreckingball/src/main.ts:72` (`onBall`): `if (!S) return false;` (only called from `pointerdown` after `ready` is true, and `ready` is set after `S = createScene(...)`).
- `wreckingball/src/main.ts:78` (`pointerdown`): `|| !S` (`ready` guarantees `S !== null`).
- `wreckingball/src/main.ts:95` (`pointermove`): `|| !S` (`pointer.mode === 'hold'` is only set in `pointerdown` after `S !== null`).
- `wreckingball/src/main.ts:161` (`tick`): `if (!S) return false;` (`tick` runs only via `wake()` when `ready` is true, or `?qa` after `S` is created).
- `wreckingball/src/main.ts:176` (`render`): `if (!S) return;` (all callers run only after `S = createScene(...)` or check `S`).
- `wreckingball/src/main.ts:227` (`pagehide`): `S?.dispose()` (listener registered after `S` is assigned and `S` is never reset to `null`).
- `wreckingball/src/scene.ts:360` (`update`): `if (fulls.instanceColor)` / `if (halves.instanceColor)` (`sim.bricks` always contains both full and half bricks, so `setColorAt` allocates both `instanceColor` buffers before `needsUpdate`).
- `wreckingball/src/sim.ts:364-365` (`ballStep`): `const t = b.held || b.lift?.at; if (!t) return;` (inside `if (b.held || b.lift)`, so either `b.held` or `b.lift.at` is always a `Vec3`).
- `wreckingball/src/sim.ts:531` (`flights`): `if (p.st !== 3 || !p.fly) continue;` (`p.st = 3` is set only in `launch()` together with `p.fly = { ... }`, and `p.fly = null` is set only with `p.st = 0`).
- `wreckingball/src/sound.ts:133` (`shot`): `if (!kit.out) return;` (`shot` is only called from `tick` after `voices()` checked `!kit.out`, and `shared/stim.ts` never clears `kit.out`).

### toycmp result
- `toycmp.mjs "$PWD" wreckingball /private/tmp/claude-501/s/013906495305/scratchpad/wbcmp`: `same 1 of 5 differ: main scene sim sound` (`dust.ts` is identical to HEAD).
- `diff -ru old new` shows only the 10 hunks containing the 11 unreachable guards listed above; zero other logic or syntax changes.

### Build and check output
- `npm run build`: succeeded (`wreckingball/dist/main.js 68.3kb`).
- `npm run check`: `ok   wreckingball/tsconfig.json` (0 errors in `wreckingball`; 44 of 45 projects ok).
- Failure outside `wreckingball` (not touched): `FAIL doner/tsconfig.json` (2 errors: `doner/src/knife.ts:128`, `doner/src/slices.ts:33`).

## Notes (Claude)

- Logic check: dust.ts matches HEAD; main, scene, sim and sound differ only by the 11 listed guards, each on a path that cannot happen or one where HEAD threw a TypeError.
- Frame check: the first frame shows the ball, chain, wall and shadow; 0 console errors; no 404s.
- Open: the swing itself. The pane was hidden, so requestAnimationFrame did not run.

## Summary of Changes

- Five modules moved to wreckingball/src/*.ts under strict; index.html loads ./dist/main.js; four stale modulepreload lines removed; tsconfig.json and src/README.md added.
- Logic matches HEAD except 11 guards on paths that cannot happen. First frame checked; the swing check skipped on Tom's word.
