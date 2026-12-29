---
# stimming-xa5o
title: 'Gas giant: port to TypeScript'
status: completed
type: task
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-07T04:35:31Z
updated_at: 2026-12-07T04:51:23Z
parent: stimming-3s8z
---

Tom, 2026-12-06: "Yes, start them" (Gas giant, Tornado, Pool). Kimi 2 ports it. The next group in docs/plans/ts-shared-fx.md Track B, the port step only. Main shelf, S tier. Eleven modules move to src/; twisters.js stays JavaScript because probe-flipbook.html imports it. Standard: docs/standards/typescript.md.

- [x] main.js and ten modules move to src/*.ts; index.html loads ./dist/main.js
- [x] Stale modulepreload line removed
- [x] gasgiant/tsconfig.json and src/README.md
- [x] The module table in docs/toys/gasgiant.md names src/*.ts
- [x] npm run build and npm run check: 0 errors for the toy
- [x] Logic check (Claude): type-stripped src matches HEAD's files
- [x] Frame check in the in-app pane (Claude): first frame, 0 errors, 0 404s (pane hidden: no still)
- [x] Review (Gemini), then commit (Claude)

## Report

Port complete. Eleven modules moved to `src/*.ts`; the old files are deleted. `twisters.js` and both probe pages are unchanged. The page loads `dist/main.js`; its importmap and remaining lines are unchanged. `src/README.md` lists all eleven modules. Only the toy doc's file table changed. No commit or staging.

Strict errors fixed: exported data tuples; lightning, sound and benchmark records; dev controls; WebGL programs and targets; bake jobs; QA globals; zone keys; pointer and gesture state. Gas giant has zero errors. No `any`, non-null assertion, definite-assignment marker, suppression, new guard, `instanceof` filter or kind filter.

Assertions, all at static-data, DOM, JSON, shared-helper or WebGL boundaries:
- `world.ts:15,94`: vector map and spread results are fixed three- and four-number tuples.
- `bolts.ts:8,49`: the existing bolt filter produces storm layers; a positive rate proves the selected storm exists.
- `sound.ts:27,28,41,48`: the live shared audio kit supplies its output and loaded noise buffer.
- `bench.ts:52,71,75`: the row gains its text immediately; depth labels are number-string pairs; `__bench` is the browser result global.
- `benchmode.ts:7`: `mem.has` proves the storage map returns a string.
- `main.ts:45,46`: Spark's page structure is not involved; Gas giant's own HTML supplies the stage and failure elements.
- `main.ts:57`: the slider target starts null and later holds a number.
- `main.ts:81`: session JSON narrows to the resume record.
- `main.ts:149,150,200,212`: dev defaults are static strings or numbers; the shared shell supplies persisted values and accepts the existing dev rows.
- `main.ts:223`: the canvas supplies its WebGL2 context after the existing setup guard.
- `main.ts:224`: setup fills `P`, `T` and `bloom`; their original null and empty-object initial values stay unchanged.
- `main.ts:261`: `bakeStrips` runs only inside the existing `BK.job` branch.
- `main.ts:303,730`: camera vectors and their normalized forward vector are three-number tuples.
- `main.ts:323`: `zoneFor` selects one of the four declared zone orders.
- `main.ts:635`: setup creates the swirl target before rendering.
- `main.ts:149,150,923`: `as const` preserves slider, choice and pointer-event literal types.

Compare: `toycmp.mjs` reports `same 9 of 11 differ: clouds main`. `diff -r` shows four import lines only. `clouds.ts` and `main.ts` use the required `../twisters.js`. Esbuild elides unused `R` and `C_SOUND` imports from `main.ts`; their modules remain imported for other exports. No executable statement differs.

Verification: standalone strict check passed. `npm run build` passed, including `gasgiant/dist/main.js` at 134.9 kb. `npm run check` reports `ok gasgiant/tsconfig.json`. Full result: `1 of 54 failed: tornado/tsconfig.json`. All reported errors are outside Gas giant, in the concurrent `tornado/src/` port. They were not changed.

Open: Claude logic and frame checks; Gemini review; Claude commit.



## Review: gasgiant

Clean strict port across all eleven modules: 0 tsc errors, zero any, zero `!`, zero definite-assignment markers, and zero new guards. One must-fix doc update for `bench` and `benchmode`.

Must-fix:
- docs/toys/gasgiant.md:125 (must-fix): still names `bench.js` and `benchmode.js` (`a table to copy (`bench.js`, `benchmode.js`)`) after deleting them and moving them to `src/bench.ts` and `src/benchmode.ts` (hard rule 9). Also add `src/bench.ts` and `src/benchmode.ts` rows to the `## Files` table (lines 108-121) so the table covers all eleven modules in `src/`.

Nits:
- gasgiant/src/sound.ts:41 (nit): `s.buffer = kit.noise as AudioBuffer` is redundant; line 39 already checks `if (bed || !kit.noise) return;`, narrowing `kit.noise` to `AudioBuffer`.
- gasgiant/src/main.ts:24 (nit): `Prog` puts `_steps?: number` on `Prog` instead of `Prog['u']`, while lines 277 and 722 read and write `M.u._steps` (only passes because `WebGLUniformLocation` is an empty interface in DOM types).

Verified checks:
- Casts, `!`, and guards: confirmed zero `!`, zero `let x!: T`, zero `any`, and zero new guards. All casts in `## Report` are accurate and none hide a runtime mismatch (the remaining `as` casts in `world.ts`, `bolts.ts`, `sound.ts:27,28,48`, `bench.ts`, `benchmode.ts`, and `main.ts` sit at tuple-map, DOM, JSON, shell, or setup boundaries).
- Unused `R` and `C_SOUND` imports: `main.ts` still imports `./world.js` (line 11) and `./sound.js` (line 19) in the same order for other exports; neither `R` nor `C_SOUND` is a getter or has side effects, and esbuild elides only the unused bindings. No change to module load order or side effects.
- Dynamic `import('./bench.js')` and `?bench`: verified in `gasgiant/dist/main.js` (lines 11-111 and 3120-3124). Because `tools/build.mjs` bundles without splitting and `keepOutside` keeps `src/` files internal, esbuild inlines `src/bench.ts` as a lazy `__esm` thunk (`init_bench`, `bench_exports`) and rewrites `import('./bench.js')` to `Promise.resolve().then(() => (init_bench(), bench_exports))`, so `?bench` works from the bundle with no 404. Also verified `src/benchmode.ts` (inlined at dist line 113): although ES module static imports (`shared/stim.js`, `shared/intro.js`, etc.) evaluate before the bundle body, none of those shared modules read `localStorage` or `sessionStorage` at module load time, so `benchmode.ts` still patches `Storage.prototype` before any storage access.
- `gasgiant/index.html`: removes only `<link rel="modulepreload" href="./main.js">` and swaps `./main.js` for `./dist/main.js`; importmap and remaining modulepreloads untouched.
- `gasgiant/tsconfig.json`: exact copy of `fakecash/tsconfig.json`; `tsc -p gasgiant/tsconfig.json --noEmit` reports 0 errors.
- `gasgiant/src/README.md`: accurately lists all eleven modules in `src/`, build output, dev URL, and check command.
- `twisters.js` and probe pages: `twisters.js` stays in `gasgiant/` untouched; `gasgiant/dist/main.js` imports `../twisters.js` (resolving to `gasgiant/twisters.js`), and `probe-flipbook.html` / `spike-twister.html` stay working.

## Summary of Changes

- Eleven modules moved to gasgiant/src/*.ts under strict; twisters.js stays JavaScript for the probe pages; index.html loads ./dist/main.js; tsconfig.json and src/README.md added; docs/toys/gasgiant.md names src/*.ts.
- Logic check: nine files match HEAD; clouds and main differ only in import lines. No guards.
- Frame check: first frame, 0 errors, 0 404s (pane hidden, no still).
- Gemini review: one must-fix (bench.js and benchmode.js named at doc line 125), fixed by Claude; nits (a redundant noise cast, the _steps field type) go to a later step.
