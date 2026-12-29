---
# stimming-00fb
title: 'Oscilloscope: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:scope
created_at: 2026-12-07T06:19:50Z
updated_at: 2026-12-14T20:08:10Z
parent: stimming-3s8z
---


Tom (2026-12-06): "ok" (Scope, then Viaduct).

- [x] The main inline module in scope/index.html to scope/src/main.ts; the six-line intro script stays inline
- [x] index.html loads ./dist/main.js; tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in scope
- [x] ports.md row 19, frame check, commit and push

## Report

Ported Oscilloscope (`scope/`) main inline module script (line 86 to `</script>`) from `scope/index.html` to `scope/src/main.ts`, kept the six-line intro script inline word for word, replaced the main inline script with `<script type="module" src="./dist/main.js"></script>`, and added `scope/tsconfig.json`. Kept all page-relative fetch paths (`*.mid`, `*-kit.json`, `*-kit.mp3`, `model.mp3`) unchanged.

### Checks
- `inlinecmp.mjs`: `SAME 3595 lines`, `diff -u` empty (0 logic differences, 0 guards).
- `npm run build`: built `scope/dist/main.js` (147 KB).
- `npm run check`: `ok scope/tsconfig.json` (0 errors in `scope`).
- No `let x!: T`, no `any`, no `@ts-` comments, no guards in `scope/src/main.ts`.

### Casts (`as`) and non-null assertions (`!`) in `scope/src/main.ts`
- `as` (7):
  - L88: `keys: false as unknown as []` (`shared/stim.ts` types `BarSpec.keys` as `KeyEntry[] | undefined`, while Scope passes `false` to disable the key strip).
  - L103: `stage.querySelector(".fail") as HTMLElement` (static fallback `<p class="fail">` element for `.hidden = false`).
  - L1270: `(ch as TapeChunk).M` (after `if (full) return;`, `ch` came from `tape.chunks.get(j)` which holds `TapeChunk`, not `FullChunk`).
  - L1720: `[[B.scope.gain, ...], [B.mix.gain, ...]] as [AudioParam, number][]` (heterogeneous tuple-array literal annotation).
  - L1987: `[[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as [number, string][]` (heterogeneous tuple-array literal annotation).
  - L2885, L2901: `e.target as Element` (keydown event target boundary preserving HEAD `e.target.closest?.(...)`).
- `!` (126):
  - DOM / WebGL / 2D canvas setup lookups: `#stage`, `canvas`, `#snd-tag`, `#spin-tag`, `#phos-tag`, `#full-tag`, `#wave-tag`, `#stop-tag`, `canvas.getContext("webgl2", ...)!` (still checked by `if (!gl) fail();`), `gl.createProgram()!`, `gl.createShader()!`, `gl.getActiveUniform()!`, `gl.createTexture()!`, `gl.createFramebuffer()!`, `hud.getContext("2d")!`, `#figure` (L99-102, L1986, L1988, L1996, L2038, L2044, L2086, L2462, L2466, L2942).
  - `shared/stim.ts` handles: `kit.out!` inside `ensureChain` when `kit.live()` is active (L283); `ui.slider!` and `ui.choice!` where `bar` defines both (L2793, L2837, L2841).
  - Map lookups immediately after `.set()` when absent: `sampleKits.get(name)!` (L1564), `renders.get(url)!` (L1649), `buses.get(n.tr)!` (L1680, L1681).
  - Narrowed / invariant state (mostly across closures or after `tape?.t0` / `if (tape)` / `if (S.from)` checks): `S.from!` (L1049 x3), `S.octUp!` (L1074), `p.lag!` (L1092 x2), `p.tone!` (L1110, falls back to `TONES.soft` when undefined), `T.song!`/`T.parts!`/`T.k!`/`T.main!` inside `renderStep` (L1202-1235), `tape!`/`me.song!`/`ch.rate!`/`ch.AR!`/`tape.parts!`/`tape.song!`/`tape.mainK!` inside tape playback/render/HUD/wheel helpers that only run while `tape` is loaded and active (L1242-1491, L1688-1711, L2061-2079, L2210-2231, L2700-2734), `glass!` in `present()` after `layout()` -> `paintGlass()` (L2531).

## Summary of Changes

- Gemini moved the main inline module to `scope/src/main.ts`; the six-line intro script stays inline. Claude checked and committed.
- Check (Claude): inlinecmp 3595 lines same; `npx tsc -p scope/tsconfig.json` 0 errors. The page loads `dist/main.js` (200) and reaches first frame; the song and kit files load page-relative (200); no script errors.
- Nit, kept: `keys: false as unknown as []` in the bar spec. `BarSpec.keys` in `shared/stim.ts` does not allow `false`, which Scope passes at HEAD. A fix is a `shared/` change.
