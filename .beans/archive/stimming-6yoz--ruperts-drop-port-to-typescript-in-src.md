---
# stimming-6yoz
title: 'Rupert''s drop: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:rupert
created_at: 2026-12-07T06:55:19Z
updated_at: 2026-12-14T20:08:20Z
parent: stimming-3s8z
---


Tom (2026-12-06): "Yes, start them" (Rupert, then Night vision).

- [x] Inline module in rupert/index.html to rupert/src/main.ts; index.html loads ./dist/main.js
- [x] tsconfig.json; stagelab.html stays as it is
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in rupert
- [x] Toy doc, frame check, commit and push

## Report

Ported Rupert's drop (`rupert/`) to TypeScript in `rupert/src/`:
- Moved the inline `<script type="module">` (L93-L2288) from `rupert/index.html` to `rupert/src/main.ts`, updated the 6 `../shared/` imports to `../../shared/`, and replaced the inline script with `<script type="module" src="./dist/main.js"></script>`.
- Added `rupert/tsconfig.json` (copy of `window/tsconfig.json`). Left `rupert/stagelab.html` untouched.

### Checks
- `inlinecmp.mjs` (`rupert/src/main.ts` vs `HEAD:rupert/index.html`): `SAME 2197 lines`, empty `diff -u`.
- `npm run build`: built `rupert/dist/main.js` (81.2kb), `node --check` passes, all 6 `../../shared/` imports preserved.
- `npm run check`: `ok rupert/tsconfig.json` (60 projects, 0 errors).

### Guards, `any`, `!:`, `as`, and `!` in `rupert/src/main.ts`
- Guards added: none (0).
- `any` / `@ts-` directives: none (0).
- `let x!: T`: none (0).
- `as` casts (7):
  - L63 `stage.querySelector('.fail') as HTMLElement`: DOM boundary for the `.fail` fallback element in `rupert/index.html`.
  - L85 `gl.createProgram() as Program`: attaches the cached uniform helper `p.u` onto the `WebGLProgram` returned by WebGL2.
  - L1097 `a.map((v, i) => v + (b[i] - v) * t) as T`: `Array.prototype.map` widens tuple `T` (`Vec3` or `Vec4`) to `number[]`.
  - L1145 `p1.map(...) as Vec4`: `Array.prototype.map` widens 4-tuple to `number[]`.
  - L2002 `tip.pts.reduce(...).slice(0, 3) as Vec3`: `Array.prototype.slice(0, 3)` widens to `number[]`.
  - L2048, L2154 `e.target as Element`: DOM event target boundary for `.closest?.(...)`.
- `!` non-null assertions (70):
  - L21 `document.getElementById('stage')!`: `#stage` always exists in `rupert/index.html`.
  - L61 `canvas.getContext('webgl2', ...)!`: checked immediately on L62 (throws if null or missing `EXT_color_buffer_float`); needed so nested function declarations see non-null `gl`.
  - L70, L73, L89, L96, L106, L112, L1294, L1391, L1394, L1397: WebGL2 resource creation (`createShader`, `createTexture`, `createFramebuffer`, `createVertexArray`, `createBuffer`) and error logs (`getShaderInfoLog`, `getProgramInfoLog`) on verified WebGL2 context.
  - L1283, L1508, L1512, L1537, L1999-2001, L2004, L2008, L2010 `cut!`: initialized to `null` as in HEAD; always set in `snip()` before entering `snip` or `burst` states where `frontAt`, `cutterPose`, `pose`, and `startBurst` read it.
  - L1439, L1536, L1552, L1555, L1770, L2019, L2031, L2033-2034, L2040, L2044, L2052, L2131 `sched!`: initialized to `null` as in HEAD; always set at the start of `startBurst()` before `makeDust` or any `burst`-state path reads it.
  - L1540-1541, L1543, L1547-1550, L2025-2026 `tipPose!`: initialized to `null` as in HEAD; always set in `startBurst()` before `pose` or `burstEvents` runs in `burst` state.
  - L1469, L1978, L2097 `axisOf(...)!`: called on non-empty drop chains (`pts.length >= 2` / `REST.length >= 2`), where `axisOf` always returns a finite nearest axis point.
  - L1661-1662, L1728, L1735, L1756, L1761 `hdr!`: initialized to `null` as in HEAD; always allocated by `resize()` before `draw()` runs.
  - L1793, L1813 `kit.out!`: `partial` and `hiss` are only called after `live()` returns a live `AudioContext`, which creates `kit.out`.
  - L2012-2013, L2015, L2033, L2062-2063, L2193 `ui.slider!`: declared in the `initPage` bar spec at L25.
  - L2112 `best.r!`, `best.s!`: guarded by `best.d < 22` after `best.d` starts at `1e9`, so `r` and `s` were set in the loop.

## Summary of Changes

- Gemini moved the inline module to `rupert/src/main.ts`; Claude checked and committed. `stagelab.html` stays as it was.
- Check (Claude): inlinecmp 2197 lines same; `npx tsc -p rupert/tsconfig.json` 0 errors. The page loads `dist/main.js` (200) and reaches first frame; no script errors.
- `docs/toys/rupert.md`: the bar line names `src/main.ts:33`; the file table has a `src/main.ts` row.
