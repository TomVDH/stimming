---
# stimming-c9do
title: 'Star Chart: port to TypeScript in src/'
status: completed
type: feature
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-07T10:11:17Z
updated_at: 2026-12-14T20:09:53Z
parent: stimming-3s8z
---


Tom (2026-12-07): 'why is that a port rule? make this typescript?? port it'.

Outside users of starchart/*.js: accesslab/type-sandbox.html, starchart/lab.html, starchart/spike-*.html, tests/starchart-*.test.mjs, and other code (grep). They move with the port.

- [x] Step 1: tools/build.mjs: add starchart to the existing `extras` map, one entry per file that a page outside main.js imports
- [x] Step 2: all starchart/*.js to starchart/src/*.ts word for word (git mv), local imports './x.ts', shared imports one more ../; import.meta.url CSS and base paths one more ../
- [x] Step 3: index.html loads ./dist/main.js; pages import ../starchart/dist/<x>.js; tests import starchart/src/<x>.ts
- [x] Step 4: types (strict, 0 errors), compare each file to HEAD after type stripping
- [x] Step 5: Claude: live check (first frame, Info and annex, lab, type sandbox, photos), choir test, commit and push

Progress:
- Step 1: added `starchart` (12 entries: sun, chart, glyphs, facts, info, rail, clock, choir, legacy, sound, articles, identity) to `extras` in `tools/build.mjs`; `node --check` clean.

- Step 2: git mv all 24 starchart/*.js to starchart/src/*.ts, added starchart/tsconfig.json, updated local/shared/import.meta.url paths; portcmp reports 20 of 24 identical and only the 4 expected import.meta.url ../ diffs (chart.ts, clock.ts, info.ts, rail.ts); npm run build wrote all 13 starchart/dist/*.js bundles cleanly.

- Step 3: updated starchart/index.html (./dist/main.js, dropped 5 moved modulepreloads), starchart/lab.html, starchart/spike-codex.html, starchart/spike-codex-2.html, starchart/spike-identity.html, accesslab/type-sandbox.html, tests/starchart-choir.test.mjs, tests/starchart-portraits.test.mjs. Node 26 strips .ts cleanly: starchart-choir.test.mjs passes 3/3. starchart-portraits.test.mjs fails on pre-existing HEAD import chain (commit 40986d9a: portrait-frame.ts -> render.ts -> shared/stim.js -> https://cdn.jsdelivr.net/npm/culori@4.0.1/+esm, ERR_UNSUPPORTED_ESM_URL_SCHEME). Paused with QUESTION.



## Report

### Verification
- Type check: `npx tsc -p starchart/tsconfig.json --noEmit` exits 0 (0 errors). `npm run check` reports `ok   starchart/tsconfig.json`.
- Build: `npm run build` writes all 13 bundles in `starchart/dist/` (`main.js` plus 12 extras: `sun`, `chart`, `glyphs`, `facts`, `info`, `rail`, `clock`, `choir`, `legacy`, `sound`, `articles`, `identity`); all 13 pass `node --check`.
- Stripped JS compare (`GIT_CONFIG_GLOBAL=/dev/null node tools/portcmp.mjs starchart`): 20 of 24 files identical to HEAD. The only 4 diffs are the expected `import.meta.url` `../` path shifts (verified full line diff: zero other lines differ besides `.js` -> `.ts` dynamic imports):
  - `starchart/src/chart.ts`: `chart.css` -> `../chart.css`
  - `starchart/src/clock.ts`: `clock.css` -> `../clock.css`
  - `starchart/src/info.ts`: `./` -> `../`
  - `starchart/src/rail.ts`: `rail.css` -> `../rail.css`
- Tests (`node --test tests/starchart-choir.test.mjs tests/starchart-portraits.test.mjs`, Node v26.10.0):
  - `tests/starchart-choir.test.mjs`: 3/3 pass.
  - `tests/starchart-portraits.test.mjs`: fails with `ERR_UNSUPPORTED_ESM_URL_SCHEME` (`https:`), pre-existing on HEAD from commit `40986d9a` (`portrait-frame` imports `MAX_CME` from `render`, which imports `shared/stim.js` -> `https://cdn.jsdelivr.net/npm/culori@4.0.1/+esm`). Kept unchanged per instruction (`proceed`).
- Zero `any`, zero `let x!: T`, zero `@ts-ignore`/`@ts-expect-error`, zero added runtime guards across all 24 `starchart/src/*.ts` files.

### Outside files changed
- `tools/build.mjs`: added `starchart` (12 extra entries) to `extras`.
- `accesslab/type-sandbox.html`: updated 8 dynamic imports from `../starchart/*.js` to `../starchart/dist/*.js`.
- `tests/starchart-choir.test.mjs`: updated imports to `../starchart/src/*.ts`.
- `tests/starchart-portraits.test.mjs`: updated imports to `../starchart/src/*.ts`.
- HTML pages inside `starchart/`: `index.html` (`./dist/main.js`, dropped 5 moved modulepreloads), `lab.html`, `spike-codex.html`, `spike-codex-2.html`, `spike-identity.html` (updated to `./dist/*.js`).

### Every `as`, `!`, `let x!: T`, and guard in `starchart/src/*.ts`
- `let x!: T`: none (0).
- Added guards: none (0).
- Files with zero `as` and zero `!` (9): `articles.ts`, `clock.ts`, `eggs.ts`, `fluid.ts`, `glyphs.ts`, `infall.ts`, `rail.ts`, `sky.ts`, `tde.ts`.
- `bake.ts`:
  - L36, L78, L84 `as CanvasRenderingContext2D`, L79 `f.getContext('2d')!`: canvas 2D context boundary (replaces HEAD JSDoc `@type`).
  - L49, L114, L127 `(globalThis) as SolarGlobal`, L114 `.__solar!`: `?qa` global handle boundary (replaces HEAD JSDoc `@type {any}`).
  - L51 `(document.getElementById('stage')) as HTMLElement`: stage DOM boundary (replaces HEAD JSDoc `@type`).
- `chart.ts`:
  - L118 `PICTURES.get(id)!`: callback id comes from `PICTURES.keys()`.
  - L143 `['More', ...] as [string, string[]]`: tuple narrowing for group list.
  - L144, L145 `byId.get(...)!`: ids filtered by `byId.has(id)`.
- `choir.ts`:
  - L173, L468 `Object.fromEntries(...) as FxMap` / `as ZoomMix`: `Object.fromEntries` returns `Record<string, V>`.
  - L174 `k as FxKey`, `o[k as FxKey]!`: `for..in` key and value narrowing on `Partial<Record<FxKey, number>>`.
  - L502, L512 `as Record<ChordKind, ...>` / `as Record<VoicingKey, ...>`: object literal lookup by union key.
  - L507, L518 `.filter(Boolean) as number[]` / `as [number, number, number][]`: `filter(Boolean)` narrowing.
  - L546 `k.ah.get(key)!`, L560 `k.irs.get(rev)!`: immediately preceded by `Map.has(...)`.
  - L647 `as unknown as ChoirNodes`, L727 `as WobbleNodes`, L749 `as unknown as ChoirVoice`, L800 `as unknown as ChoirLayer`, L1228 `as unknown as GlowHandle`: objects populated incrementally across setup lines before use/return.
  - L731 `n.air!`: built whenever `live || p.wob > 0`.
  - L783 `mg!`: assigned together with `m` inside `if (p.wave === 'fm')`.
  - L827 `ac.createGain() as NoteGain`: Web Audio `GainNode` with custom voice metadata fields attached.
  - L840, L961, L973 `first!`, `firstV!`: inside `if (prog)` where `first` and `firstV` are non-null.
  - L882 `n.fxDry!`: assigned together with `n.fxWet` on the same line.
  - L946 `['high', 'mid', 'low'] as RestKey[]`, L1073 `[...] as (keyof VoicePreset)[]`: literal key list indexing.
  - L975, L976, L979, L980, L996 `prog!`, `slotState!`: `changeChord` only runs when `nextChord < until`, which requires `prog` and `slotState` non-null.
  - L1224 `p.chord as ChordKey`: fallback branch when `p.chord !== 'current'` or `notes` absent.
  - L1294 `list.shift()!`: inside `while (list.length >= max)` with `max >= 1`.
  - L1341 `(o as GlowOsc).o || (o as OscillatorNode)`: union over blast (`OscillatorNode[]`) and glow (`GlowOsc[]`) lists without changing JS expression.
- `facts.ts`:
  - L121 `as [string, string | null][]` and `.filter(...) as [string, string][]`: tuple and non-null filter narrowing.
- `identity.ts`:
  - L78, L81, L90, L92, L93, L106, L107, L144, L147, L148, L160, L176, L181, L182, L203, L211, L222 `querySelector(...)!`: required DOM elements in `spike-identity.html` and generated SVG template.
  - L86, L92, L93 `as unknown as string`: preserves HEAD numeric arguments passed to `setAttribute` without altering JS.
  - L87 `as [string, number][]`: tuple array narrowing.
  - L177, L178, L183 `e.currentTarget as HTMLElement`: button click listener `currentTarget`.
  - L188 `[...ribbon.children] as HTMLElement[]`, `document.activeElement as HTMLElement`: focusable button children of ribbon.
- `info.ts`:
  - L31 `as [number, string][]`: tuple literal narrowing.
  - L60 `at[2]!`: optional tuple element present when `at` matched with third item.
  - L64 `as HTMLElement | null`: DOM query result (replaces HEAD JSDoc `@type`).
- `legacy.ts`:
  - L7 `Object.fromEntries(...) as FxMap`, `o[k]!`: `Object.fromEntries` boundary and value checked `!= null`.
- `main.ts`:
  - L78 `localStorage.getItem(k)!`, L96 `{ 50: ..., 75: ..., 100: ... } as Record<string, string>`, `localStorage.getItem(hr)!`: `localStorage` migration boundaries.
  - L101, L102, L896, L989, L992, L1023 `#stage`, `.fail`, `.stim-frame`/parentElement `!`: required toy page shell DOM elements.
  - L113 `savedStar!`: checked via `STARS[savedStar!]` lookup.
  - L187, L193 `RATES.find(...)!`, L812 `FX.find(...)!`, L845, L898 `PICKS.find(...)!`, `.match(...)!`, L924 `ACT_STEPS.find(...)!`: lookups against closed static tables whose keys always match.
  - L287 `cam.glide as { from: number; t0: number }`: `stepGlide()` only called when `cam.glide` is truthy.
  - L661 `as Mat3`, L699, L700, L1307, L1365 `as Vec3`: `.map` on 3-element index arrays returns `number[]`.
  - L710, L1303 `B.ns!`, L1169-L1172 `STARS[shown].superflare!/puff!/burst!/clumps!`, L1258-L1259 `B.hole!`, L1703 `STARS.powehi.hole!`, L1855 `STARS[shown].quake!`: guarded by prior truthiness check or known star definition.
  - L724 `globalThis as { __solar?: SolarQAHandle }`, `gl!`, L2283, L2288 `gl!`, L1537, L1623 `ren!`: WebGL context and renderer initialized in `setup()` before `draw()`/`snap()`.
  - L785, L789, L813, L1076, L1116 `gv`/`fv`/`fxv`/`cardStyle`/`makeSound` `as`: Signal bar generic setting value read boundaries.
  - L840 `ui.action('star')?.tray as StarTray | null`: ribbon tray handle exposes `toggle()` and `sync()` beyond minimal `TrayHandle`.
  - L1094, L2244 `e.target as Element`: keydown event target boundary (keeps `e.target.closest?.(...)` identical to HEAD).
  - L1147, L1150 `as Record<string, number>`: lookup map indexed by detail string.
  - L1313 `t as Prominence` / `t as Region`: discriminated by `prom` boolean returned alongside `t` from `pickAt()`.
  - L1331 `hoverAt!`: `c === 'pointer'` only set when `hoverAt` is non-null.
  - L1465 `as unknown as MainFrame`: `frameState` holds `band: null` and `data: null` until `makeFrame()` populates them on every draw.
  - L1559 `hit!`: guarded by `hs > 0` which requires `hit` non-null.
  - L1689 `f.compR!`: assigned via `f.compR ??= new Float32Array(2)` two lines earlier.
  - L1820 `vl!`: guarded by `vw > 0` which requires `vl` non-null.
  - L1959 `egg!`: `startEgg(...)` returns `true` only when `egg` is assigned.
  - L1971 `egg as VoiceEgg`: guarded by `const voice = egg?.kind === 'voice'`.
- `portrait-frame.ts`:
  - L19 `as unknown as RenderFrame`: frame object populated across the following loop/lines before return.
  - L62 `b.style!`: numeric comparison (`undefined >= 2` is false in JS, identical to HEAD).
- `portrait-hover.ts`:
  - L20, L34, L35, L36 `studio!`, `active.dataset.id!`, `tile.dataset.id!`, `tile.querySelector('.portrait')!`: studio and tile attributes always present on rendered portrait tiles.
- `render.ts`:
  - L1648 `B.nebArc!`, L4878, L4976 `v.veil?.[0]!`, L4840, L4850, L4855 `n!`: optional numeric comparisons/guard-narrowed counts preserving HEAD JS expressions.
  - L4231 `gl.fenceSync(...)!`: WebGL2 fence sync non-null while context alive.
  - L4248 `skies.get(k)!`, L4277 `finals.get(kind)!`: immediately after `.set(...)` if absent.
  - L4271, L4287 `opts.star!`: `STARS[opts.star] || STARS.sun` lookup boundary.
  - L4323 `P as unknown as FluidPrograms`: `P` merges `fluidPrograms(gl)` when `opts.fluid` is true.
  - L4364 `{ tex: lut } as Target`: bare texture wrapper passed to `bind()` (which reads `.tex`).
  - L4437 `gasPath!`: guarded by `if (gasPath && ...)`.
  - L4594 `p.t!`: 3D texture created when `p` is initialized.
  - L4790 `v.holeHold!`: inside `if (blendH)` where `(v.holeHold ?? 0) > 0`.
  - L4839 `as [ParticleGeo, ...][]`: heterogeneous tuple array for swirl and TDE draws.
  - L4870 `raySrc!`, L4875, L4950 `rays!`, L4928-L4952 `volA!`, `volB!`, `volH!`: allocated in `resize()` whenever `hdr` is non-null (`raySrc` allocated when `holeRays` is true).
  - L4918 `v.veil!`: guarded by `if (veilOn)`.
  - L4966 `v.ship2!`, L4973 `v.probe2!`: paired buffers always provided when `v.ship`/`v.probe` are set.
  - L5029, L5030, L5032 `v.post!`: after `if (!pp) return true;` where `pp = v.post ? postTargets() : null`.
- `scene-portrait.ts`:
  - L31, L72, L80 `.getContext('2d')!`: 2D canvas context on freshly created canvases.
  - L58-L60 `bounds!`: inside `else if (b)` after `if (b && !bounds)` guarantees `bounds` is non-null.
  - L91 `as [boolean, number][]`: tuple pair array for loop blend weights.
- `sound.ts`:
  - L35 `band as string`: `STARS[band]?.reach || 1` preserves optional lookup without changing JS.
  - L39, L40 `opt(id) as boolean | undefined` / `as number | undefined`: Dev setting callback return boundary.
  - L56, L111, L315, L328 `kit.out!`: guaranteed non-null whenever `kit.live()` returns a live `AudioContext`.
- `sstars.ts`:
  - L119 `cv.getContext('2d')!`: 2D context on freshly created overlay canvas.
- `sun.ts`:
  - L122 `as Vec4` / `as StarNs | null` / etc. (13 defaults on `STAR_DEF`): types the shared default record fields so `STARS` values inherit `StarSpec`.
  - L663 `paths.get(bin)!`: immediately preceded by `if (paths.has(bin))`.
  - L673 `st as Vec4`: 4-element stream point tuple.
