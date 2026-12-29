---
# stimming-n7l4
title: 'Soap cutting: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:soap
created_at: 2026-12-07T07:15:43Z
updated_at: 2026-12-14T20:12:23Z
parent: stimming-3s8z
---


Tom (2026-12-07): "Yes, start them" (Glass, then Soap).

- [x] The main inline module in soap/index.html to soap/src/main.ts; the intro script stays inline
- [x] index.html loads ./dist/main.js; tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in soap
- [x] ports.md row 12, frame check, commit and push

## Report

- Files: extracted the main inline module from `soap/index.html` to `soap/src/main.ts`, replaced it with `<script type="module" src="./dist/main.js"></script>`, kept the second inline intro script (`playIntro` with `pageReady`), importmap, and modulepreloads word for word, and added `soap/tsconfig.json` (copy of `window/tsconfig.json`). Updated the shared import in `soap/src/main.ts` to `../../shared/stim.js` and kept bare dynamic imports (`three`, `three/addons/environments/RoomEnvironment.js`) unchanged.
- Logic compare (`inlinecmp.mjs` against HEAD): `SAME 3026 lines`, empty `diff -u`.
- Build & check: `npm run build` produced `soap/dist/main.js` (104.2kb, passes `node --check`); `npm run check` passed 63 projects with 0 errors (`ok soap/tsconfig.json`).
- Guards: 0. `let x!: T`: 0. `any`: 0. `@ts-` comments: 0.
- `as` casts in `soap/src/main.ts`:
  - Setup values initialized to `null` in HEAD and assigned in `start()` / `resetBar()` / `buildGeometry()` before read (`null as unknown as T`, 19 bindings across L407, L507, L1974-1975, L1979, L2332): `bar`, `vPos`, `vSoap`, `vChat`, `vIdx`, `THREE`, `renderer`, `scene`, `camera`, `stage`, `blade`, `ray`, `ndc`, `vtmp`, `barMat`, `shaveMat`, `tgt`, `pv`, `pvMat`. Keeps HEAD initial values unchanged.
  - WebKit audio fallback: L155 (`window as Window & { webkitAudioContext?: typeof AudioContext }`).
  - DOM/Event boundaries: L208 (`e as KeyboardEvent` under `e.type === 'keydown'`), L210 (`e as PointerEvent` under `e.type === 'pointerdown'`), L2728 (`panel.querySelector('.fail') as HTMLElement`).
  - Tuple `.slice()` boundaries (L776, L1056, L1871): `parent.q.slice() as Quat`, `c.slice() as Vec3`, `q.slice() as Quat`, `pc.c.slice() as Vec3`, because `.slice()` widens tuples to `number[]`.
  - Optional numeric compare: L1069 (`(pc.pops as number) > 0`), preserving HEAD `undefined > 0` (false) on non-popped pieces without altering runtime JS.
  - Bar piece literal: L2524 (`{ id: 0, ... } as Piece`), preserving the HEAD object literal without adding particle fields (`bar` is explicitly skipped by every physics loop).
  - Three.js scene graph boundary: L2568 (`(o as THREE_NS.Mesh).geometry?.dispose()` inside `sweep.old.traverse(...)`).
- `!` non-null assertions in `soap/src/main.ts`:
  - DOM: L64 (`document.getElementById('table')!`).
  - Audio setup invariants: L203 (`ac!` in `rest()` timer), L222, L225-226 (`ac!`, `scrapeHi!`, `scrapeF!` in `scrape()` after `if (!scrapeLo) return;`), L248, L282, L315, L326, L355-356, L373 (`out!` after `live()` confirms `ac` and `out` are initialized).
  - Piece invariants: L811-812, L1036, L1042, L2441 (`pc.mesh!` on armed/non-bar pieces), L962 (`pc.kin!` in `tip()`, called under `if (pc.kin)`), L1049 (`pc.gk!` when `pc.blow` is true), L1069 (`pc.pops!` inside `(pc.pops as number) > 0`).
  - Shaving invariants (after `if (sh.growing || sh.rest) continue;`, where `loose()` has initialized motion fields and `blow()` sets `gk` when `sh.blow` is true): L1326, L1328, L1333, L1339, L1342, L1355-1356 (`sh.v!`, `sh.gk!`, `sh.ang!`, `sh.reach!`, `sh.w!`, `sh.axis!`).
  - Preset plan and auto stroke invariants: L1675, L1683-1684 (`t!`, `c!`, `thru!` on `PLAN` entries; L1675 `3 - a - t!` is unused when `face === 'press'`, L1683-1684 follow `if (face === 'press')`), L1716-1717, L1726 (`st.t0!`, `st.dur!`, `st.from!`, `st.to!`, `stroke.to!` on auto strokes initialized by `nextCut()`).
  - Press state invariants: L1878 (`press!` in `sinkRing()`), L1889, L1906, L1908-1909, L1960-1962 (`pc.held!`, `h.base!`, `pr.center!` after `carve()` sets `base` and `sinkRing()` sets `center`).
  - Hover pointer pair: L2448 (`y!` inside `if (ready && !sweep && x !== null)`, since `setHover` is always called with `(number, number)` or `(null, null)`).

## Summary of Changes

- Gemini moved the main inline module to `soap/src/main.ts`; the intro script stays inline. Claude checked and committed.
- Check (Claude): inlinecmp 3026 lines same; `npx tsc -p soap/tsconfig.json` 0 errors. The page loads `dist/main.js` (200) and reaches first frame; no script errors.
- Nit, kept: the bar piece is a partial literal cast `as Piece`, as HEAD builds it; every physics loop skips the bar.
- ports.md row 12 has the note.
