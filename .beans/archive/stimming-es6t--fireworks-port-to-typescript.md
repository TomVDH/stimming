---
# stimming-es6t
title: 'Fireworks: port to TypeScript'
status: completed
type: task
priority: normal
tags:
    - toy:fireworks
created_at: 2026-12-07T00:40:48Z
updated_at: 2026-12-14T20:11:36Z
parent: stimming-3s8z
---


Tom, 2026-12-06: the next port for the crew (Kimi 2, after the inventory). Track B item 1 of docs/plans/ts-shared-fx.md, the port step only. Standard: docs/standards/typescript.md.

- [x] The inline module script moves to src/main.ts; index.html loads ./dist/main.js
- [x] fireworks/tsconfig.json
- [x] npm run build and npm run check: 0 errors for the toy
- [x] The ports.md row
- [x] Logic check (Claude): type-stripped src matches HEAD's inline script
- [x] Frame check in the in-app pane (Claude)
- [x] Review (Claude in Gemini's place), then commit (Claude)

Hand-over, 2026-12-06: Kimi 2 hit its usage limit with 135 type errors left. Gemini finishes the port (Tom: "Gemini finishes both"); Claude reviews in Gemini's place.



## Report

### Strict errors fixed
- Took `npx tsc -p fireworks/tsconfig.json --noEmit` from 135 errors to 0 (`strict: true`, zero `any`, zero `instanceof`).
- Added `[uniform: string]: THREE.IUniform` to `Uniforms`, added `Fuse`, typed `press`, `bolt`, `show`, `fuse`, `devBox`, `SHELLS` tuple locals (`pts`, `p3`, `lobe`), `buildShow` / `climbLead`, `DRAW` and shell icon helpers, bar setters, event callbacks, `nsAt` / `at`, and `next`.
- Replaced all 6 of Kimi 2's `rvb as ConvolverNode` casts with impossible-path `!rvb` narrowing guards in `boom`, `crackle`, and `soundCake`.
- Updated row 37 of `docs/plans/ports.md`.

### Definite-assignment markers (`!:`)
- `fireworks/src/main.ts:66`: `let renderer!: THREE.WebGLRenderer;` (set once in setup `try`; `catch` rethrows).

### Non-null assertions (`!`)
- `fireworks/src/main.ts:49`: `document.getElementById('stage')!` (guaranteed by `#stage` in `fireworks/index.html`).
- `fireworks/src/main.ts:70`: `stage.querySelector<HTMLElement>('.fail')!` (guaranteed by `.fail` inside `#stage` in `fireworks/index.html`).
- `fireworks/src/main.ts:3344`: `box.querySelector('header output')!` (guaranteed by `box.innerHTML` template above).
- `fireworks/src/main.ts:3347`: `l.dataset.k!` (guaranteed by `querySelectorAll<HTMLLabelElement>('label[data-k]')`).
- `fireworks/src/main.ts:3363`: `l.dataset.k!` (guaranteed by `closest<HTMLLabelElement>('label[data-k]')`).
- `fireworks/src/main.ts:3384`: `box.querySelector('.snd output')!` (guaranteed by `box.innerHTML` template above).

### Type assertions (`as`)
- `fireworks/src/main.ts:58`: `SCENES.includes(q as string) ? q as string : 'bay'` (`URLSearchParams.get` boundary; `SCENES` holds only strings, so a true check proves `q` is `string`).
- `fireworks/src/main.ts:120`: `JSON.parse(localStorage.getItem(...) as string) as Record<string, number>` (`localStorage` + `JSON.parse` boundary; `JSON.parse(null)` returns `null` which falls back to `{}`).
- `fireworks/src/main.ts:145`: `} as Uniforms;` (`U.uMoon` is attached on the next line during setup).
- `fireworks/src/main.ts:409`: `new THREE.PlaneGeometry(...) as unknown as THREE.InstancedBufferGeometry` (`@types/three` `.copy()` signature boundary).
- `fireworks/src/main.ts:577`: `linFit(0.74, 0.17, 52) as Triple` (`shared/stim.js` `linFit` returns `number[]`, always 3 elements).
- `fireworks/src/main.ts:1679`: `window as Window & typeof globalThis & { webkitOfflineAudioContext?: typeof OfflineAudioContext }` (vendor-prefixed Web Audio boundary).
- `fireworks/src/main.ts:1683`: `new Error(r.status as unknown as string)` (keeps HEAD's `new Error(r.status)` JS coercion intact).
- `fireworks/src/main.ts:2569`: 4 `saved(...) as string` casts (`localStorage.getItem` boundary; each ternary checks membership or `!= null` first).
- `fireworks/src/main.ts:2876`: `[c[0] - climbLead(c), ...c.slice(1)] as Cue` (`Array.prototype.slice` widens tuple to `(string | number)[]`; replacing index 0 keeps the 7-tuple `Cue`).
- `fireworks/src/main.ts:2944`: `+(new URLSearchParams(location.search).get('sleep') as string) || 60000` (`URLSearchParams.get` boundary; preserves HEAD's `+null || 60000`).
- `fireworks/src/main.ts:3083`: `press = { ... } as Press` (`chargeStart()` on the next line sets `step` and `pulse` synchronously before any read).
- `fireworks/src/main.ts:3110`: `(e.target as Partial<Element>).closest?.(...)` (`window` `keydown` `EventTarget` boundary; `?.` keeps non-Element targets safe).
- `fireworks/src/main.ts:3348`: `r.value = n.value = FX[k] as unknown as string` (DOM `HTMLInputElement.value` number-to-string coercion boundary; preserves HEAD JS).
- `fireworks/src/main.ts:3362-3363`: `e.target as HTMLInputElement` (3x in `box` `input` listener; `box` only contains `<input>` elements).
- `fireworks/src/main.ts:3366`: `e.target as HTMLElement` (3x in `box` `click` listener; `box` contains only HTML elements).
- `fireworks/src/main.ts:3391`: `(e.target as Partial<Element>).closest?.(...)` (`window` `keydown` `EventTarget` boundary).

### Guards (18 checks across 17 `inlinecmp` hunks; every guarded path is unreachable)
- `fireworks/src/main.ts:1656` (`zz`): `if (!zzBufs) throw new Error(...)` (kept from Kimi 2; all 3 callers at lines 1785, 1831, 1883 check `if (zzBufs)`, and `zzBufs` is never reset to `null`).
- `fireworks/src/main.ts:1700` (`smp`): `if (!sfx) throw new Error(...)` (kept from Kimi 2; all 9 callers check `if (sfx)` or `has(...)`, and `sfx` is never reset to `null`).
- `fireworks/src/main.ts:1722` (`bus`): `if (!kit.out) return;` (kept from Kimi 2; `bus(ac)` is only called with `ac` from `kit.live()` or `kit.wake()`, which always create `kit.out` in `shared/stim.ts:321-335`).
- `fireworks/src/main.ts:1779` (`lift`): `if (sw && sfx)` (`sw` comes from `take('whistle')`, which requires `has(...)`, so `sfx` is non-null whenever `sw` is truthy).
- `fireworks/src/main.ts:1812` (`boom`): `|| !rvb` (all 3 callers `soundShell`, `soundTear`, `soundImpact` call `bus(ac)` first, which sets `rvb`).
- `fireworks/src/main.ts:1862` (`crackle`): `|| !rvb` (only called from `soundShell` after `bus(ac)` sets `rvb`).
- `fireworks/src/main.ts:1872` (`crackle`): `if (!crackBufs) return;` (kept from Kimi 2; only called from `soundShell` after `bus(ac)` populates `crackBufs`).
- `fireworks/src/main.ts:1892` (`soundShell`): `if (!ac || !kit.out) return;` (kept from Kimi 2; `kit.live()` non-null guarantees `kit.out` non-null).
- `fireworks/src/main.ts:2551` (`updateLights`): `if (bI > 0.01 && bolt)` (`boltI()` returns `0` whenever `!bolt` or expired, so `bI > 0.01` guarantees `bolt !== null`).
- `fireworks/src/main.ts:2768` (`soundCake`): `if (!ac || !kit.out || !rvb || !has('cake')) return;` (`kit.live()` guarantees `kit.out`; `soundCake` runs right after 16 synchronous `fire()` -> `soundShell()` -> `bus(ac)` calls, so `rvb` is set).
- `fireworks/src/main.ts:2779` (`soundTear`): `if (!ac || !kit.out) return;` (kept from Kimi 2; `kit.live()` guarantees `kit.out`).
- `fireworks/src/main.ts:2792` (`soundImpact`): `if (!ac || !kit.out) return;` (`kit.live()` guarantees `kit.out`).
- `fireworks/src/main.ts:3022` (`chargeStart`): `if (!press) return;` (only called from `pointerdown` line 3084 immediately after assigning `press`).
- `fireworks/src/main.ts:3026` (`chargeStart`): `if (ac && kit.out)` (`kit.live()` guarantees `kit.out`).
- `fireworks/src/main.ts:3044` (`chargeTick`): `if (ac && kit.out)` (`kit.live()` guarantees `kit.out`).
- `fireworks/src/main.ts:3055` (`chargeEnd`): `if (fuse && kit.ac)` (`fuse` is only created in `chargeStart` from a live `ac`, and `kit.ac` is never reset to `null`).
- `fireworks/src/main.ts:3120` (`keydown`): `if (!ui.choice) return;` (`initPage` receives `bar.choice`, so `ui.choice` is always created).
- `fireworks/src/main.ts:3370` (`devPanel`): `if (ac && kit.out)` (`kit.wake()` guarantees `kit.out`).

### inlinecmp diff
- `inlinecmp.mjs "$PWD" fireworks /private/tmp/claude-501/s/013906495305/scratchpad/fireworkscmp`: `DIFFERENT 3653 lines`.
- `diff -u old.js new.js` shows only the 17 hunks containing the 18 unreachable guards listed above; zero other logic or syntax changes across all 3,653 lines.

### Build and check output
- `npm run build`: succeeded (`fireworks/dist/main.js 156.0kb`).
- `npm run check`: `ok   fireworks/tsconfig.json` (0 errors in `fireworks`; 43 of 44 projects ok).
- Failure outside `fireworks` (not touched): `FAIL frietkot/tsconfig.json` (340 errors in `frietkot/src/main.ts`).

## Summary of Changes

- fireworks/src/main.ts holds the inline module script, typed under strict; index.html loads ./dist/main.js. Kimi 2 started it; Gemini finished it.
- Logic check: type-stripped src matches HEAD except 18 guards. Each sits on a path that cannot happen, or on one where HEAD threw a TypeError (rvb before bus, kit.out after kit.live).
- Frame check: 0 script errors; a shell bursts with bloom, water glow and city lights.
- Nits for the split step: the non-boundary casts as Uniforms, as Press, as Cue, as Triple.
