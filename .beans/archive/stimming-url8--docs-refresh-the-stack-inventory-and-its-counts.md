---
# stimming-url8
title: 'Docs: refresh the stack inventory and its counts'
status: completed
type: task
priority: normal
created_at: 2026-12-07T00:06:50Z
updated_at: 2026-12-07T00:42:19Z
parent: stimming-3s8z
---

Tom, 2026-12-06: the stack inventory for Kimi 2 (crew tmux, pane kimi-2). docs/inventory-stack.json and docs/inventory-stack.md date from 2026-11-28 and 2026-11-30.

- [x] Rerun node tools/stackaudit.mjs --write
- [x] Update every count in docs/inventory-stack.md from the new data
- [x] Toy lists in the doc name main shelf and Slate toys only (Tom, 2026-12-06)
- [x] Find why the shell file list now holds the menu icons
- [x] Audit fix (Claude): sharedClosure() counts a fetched file but does not follow its imports
- [x] Review (Gemini), then commit (Claude)

## Report

Ran `node tools/stackaudit.mjs --write` and `node tools/stackaudit.mjs --table`. The first write attempt hit Fruit's transient missing `arils.js`; the unchanged retry passed. Fruit is 1.0 MB in the written JSON and 1.2 MB in the later table. Both are marked mid-port in the doc. Claude reruns before commit.

Updated `docs/inventory-stack.md` for 2026-12-06 and bean `stimming-url8`. Scoped lists contain 88 main-shelf and 32 Slate toys. They exclude 58 other Lab and Archive toys. The JSON keeps all 178 toys. Validation passed 61 data and scope checks. `git diff --check` passed.

### Changed counts

- Bands: recommended 167 to 168; S-tier 2 to 3. Median 60 to 63 KB. Shell 612 to 2,158 KB raw and 334 to 777 KB gzip. Font share 40 to 11 percent. Largest shared extra 109 to 412 KB. Dev total 18.2 to 17.4 MB. Train Ride dev 2.7 to 2.8 MB. East Van dev 11.3 to 10.4 MB, now outside the scoped list.
- Libraries: culori 154 to 158, main 64 to 80, other 90 to 78. three 67 to 76, main 26 to 35. WebGPU 6 to 8, main 5 to 6, other 1 to 2. Tone 17 to 16, other 6 to 5. simplex-noise main 6 to 7. GSAP 6 to 5, other 4 to 3.
- Addons: EffectComposer and UnrealBloomPass 45 to 43 each. RenderPass 43 to 40; ShaderPass 42 to 41; OutputPass 40 to 39. BufferGeometryUtils 22 to 23. RoundedBoxGeometry 17 to 18. RoomEnvironment 16 to 17. curlNoise 6 to 5. Other addons now span 1 to 11, formerly 1 to 4.
- Extensions: color-buffer float 87 to 79; half-float 30 to 27; parallel shader compile 27 to 22; float linear 14 to 13; debug renderer info 1 to 3.
- Shared modules: detail 71 to 70; glow 50 to 45; gl 49 to 178; grade 35 to 32; output 33 to 29; flare 12 to 13; sky 12 to 14; glassrain 10 to 11; smoke 8 to 10; bokeh 7 to 8; water 7 to 9; glsl-prune 5 to 7; clouds 4 to 5; daytime 4 to 7; loadwatch 2 to 3; air 1 to 4; precipfield 1 to 4.
- Hand-rolled: gl 47 to 42; oklchLinear 39 to 36; whenVisible 35 to 33; ACES 17 to 16; same ACES maths 16 to 15; pixel ratio 14 to 15; bloomChain 5 to 4; smoke phase 9 to 8; water 2 to 4; output film 35 to 34; own sky 23 to 22; bokeh 5 to 4; daytime 10 to 9.
- Gaps: voices 125 to 117; pointer 109 to 104; noise 91 to 89; dispose 62 to 71; bloom 50 to 49; envmap 31 to 34; volume 15 to 16; bicubic bloom 6 to 5; sdf 34 to 31; PBR 18 to 16.

### Shell finding

`sharedClosure()` follows this static and dynamic import chain: `shared/stim.js` -> `shared/annex.js` -> `shared/menu/dial.js` -> `shared/menu/loading.js` -> `shared/menu/icons-menu.js` -> `shared/menu/icons/all.js`. The registry statically imports every icon.

A toy page does not load the registry. Only the menu loader takes that path. A toy with an Annex dynamically imports `shared/menu/icons/mount.js` when the Annex opens, and `mountIcon()` dynamically imports only `./<id>.js`. The audit's shell size is therefore an overcount for toy pages, not a real per-toy icon download.

### Moves over 20 percent

| Count | Old to new | Cause |
|---|---:|---|
| S-tier toys | 2 to 3 | Border Run joins at 8.8 MB. |
| Shell raw | 612 to 2,158 KB | The audit follows the menu-only icon registry and other menu imports. |
| Shell gzip | 334 to 777 KB | Same menu-only import chain. |
| Largest shared extra | 109 to 412 KB | Tarp wrap's city graph passes Tornado. |
| culori main | 64 to 80 | Main shelf grew; Tornado, Glowworm, Gas giant, Launch and Turing are current additions. |
| three main | 26 to 35 | Main shelf grew; Launch and Tesseract are current additions. |
| WebGPU total | 6 to 8 | Beer pour and Planetarium join the prior six. |
| WebGPU other | 1 to 2 | Planetarium joins Jet hover outside the main shelf. |
| GSAP other | 4 to 3 | Pop no longer matches GSAP. |
| Debug renderer info | 1 to 3 | Tornado and Gas giant join Pool. |
| gl.js | 49 to 178 | The audit includes the shell graph in every toy closure. |
| smoke.js | 8 to 10 | The current graph has six scoped users and four out-of-scope users. |
| water.js | 7 to 9 | Albedo and Flare stack are current additions. |
| glsl-prune.js | 5 to 7 | Albedo and Tarp wrap bring the total to seven. |
| clouds.js | 4 to 5 | Tarp wrap brings the total to five. |
| daytime.js | 4 to 7 | Rose window, Flare stack and Scramble bring the total to seven. |
| loadwatch.js | 2 to 3 | Tarp wrap is the third user. |
| air.js | 1 to 4 | Tarp wrap, Flare stack and Albedo join Ascent. |
| precipfield.js | 1 to 4 | Wires, Tarp wrap, Flare stack and Whiteout are the current users. |
| Hand-rolled water.js | 2 to 4 | Pool and Windfarm join Bismuth and Meteor. |

No code changed. No server, browser, commit or push.

## Report 2

Read Claude's corrected `docs/inventory-stack.json`. Did not rerun the audit or edit its tool.

Moved in this pass:

- Shell raw: 2,158 KB (2,209,369 bytes) to 817 KB (836,736 bytes).
- Shell gzip: 777 KB (796,067 bytes) to 360 KB (368,353 bytes).
- Font share: 11 to 30 percent.
- Fruit own size and first open: 1.0 to 1.2 MB. Both stay marked mid-port.
- `detail.js`: 70 to 71 toys. Boomerang joins the scoped list.
- `weather.js`: 4 to 5 toys. Albedo is outside the scoped list.

The bands stay 168 recommended, 5 comfortable, 3 S-tier and 2 over. The largest shared extra stays 412 KB for Tarp wrap. `gl.js` stays at 178 because `annex.js` imports it when the Annex opens.

Removed the retired icon-registry finding from the doc. The doc now states the corrected numbers only. Validation passed 27 corrected-inventory checks. `git diff --check` passed.

## Report 3

Read the final JSON after Fruit commit `dc73b823`. Did not rerun the audit.

Changes in this pass:

- Audit date: 2026-12-06 to the JSON date, 2026-12-07.
- Median toy: 63 to 64 KB.
- Font size: 243 to 199 KB, covering the six WOFF2 files and `fonts.css`.
- Font share: 30 to 24 percent of the 817 KB shell.
- Fruit: 1.2 MB remains the displayed own size and first open. Removed both mid-port marks. Raw own size moved from 1,258,257 to 1,257,814 bytes.
- Other three.js addon range: 1 to 11 became 1 to 12. `postprocessing/Pass` has 12 users.
- `WEBGL_debug_renderer_info`: the note now names Pool, Tornado and Gas giant as GPU-name readers.
- `sky.js`: 14 to 15 toys. The scoped list is unchanged.
- Pointer gap: 104 to 106. The final JSON supersedes Gemini's 105.
- Noise gap: 89 to 90.
- Dispose gap: 71 to 72.
- Main shelf plus Slate scope: 120 to 119 toys after Yoyo left Slate. The `gl.js` list cell now says 119; its total stays 178.
- Excluded Lab and Archive toys: 58 to 59 in all three scope lines.

The displayed shell sizes stay 817 KB raw and 360 KB gzip. Raw bytes moved from 836,736 to 836,738; gzip bytes moved from 368,353 to 368,357. Bands, largest shared extra, libraries, extensions, other module counts, hand-rolled counts and other gap counts agree with the final JSON.

Full reconciliation checked sizes, libraries, addons, extensions, modules, scoped lists, hand-rolled rows and gaps against the JSON. Final review and scope checks passed. `git diff --check` passed. No mid-port marks remain.

## Summary of Changes

- tools/stackaudit.mjs: a file fetched as text (annex.js fetches menu/dial.js) counts as a download; its imports are not followed. The shell falls from 2,158 KB to 817 KB raw; the menu icons leave it.
- docs/inventory-stack.json and fxlab/data.json rewritten after the Fruit port (dc73b823).
- docs/inventory-stack.md: every count from the 2026-12-07 data; toy lists name main shelf and Slate toys only; fonts 199 KB, 24 percent of the shell.
- Crew: Kimi 2 wrote the doc; Gemini reviewed (9 findings, all applied); Claude fixed the audit and checked.
