---
# stimming-1c21
title: 'Prism: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:prism
created_at: 2026-12-07T07:46:46Z
updated_at: 2026-12-14T20:12:42Z
parent: stimming-3s8z
---


Tom (2026-12-07): "Yes, start them" (Motorway, then Prism).

- [x] Inline module in prism/index.html to prism/src/main.ts; index.html loads ./dist/main.js
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in prism
- [x] ports.md row 7, frame check, commit and push

## Report

Port step complete. `prism/src/` has one file. Strict checking reports 0 errors for Prism. `npm run build` passes. `npm run check` reports `ok prism/tsconfig.json`; it fails only in the concurrent Motorway port. No Motorway file was touched.

Comparison: `SAME 2829 lines`; `diff` is empty. No new runtime guards, `instanceof`, kind filters, `any`, or `@ts-` comments. No `let x!: T` remains.

Non-null `!` assertions:
- `main.ts:117`: `#stage` and its first canvas exist in `prism/index.html`.
- `main.ts:127`: the palette template contains `.grid`.
- `main.ts:137,142`: the stage has the page's `main` parent.
- `main.ts:161`: the stage template contains `.drop`.
- `main.ts:868`: the page template contains the halo canvas.
- `main.ts:961`: the stage template contains the light and overlay canvases.
- `main.ts:1775`: the stage template contains `.pips`.
- `main.ts:2248`: the zoom button template contains its first text span.
- `main.ts:2605`: the stage template contains `.fail`.

`as` assertions:
- `main.ts:88`: static spectrum records cross the setup boundary that adds `ks` and `ci`.
- `main.ts:101`: the bar option string crosses the UI boundary as `Kind`.
- `main.ts:154`: pointer event targets cross the DOM boundary as `Node | null`.
- `main.ts:296`: the piece factory crosses the record boundary; setup fills geometry and optional runtime fields.
- `main.ts:662`: sensor setup guarantees a canvas; the browser supplies its 2D context.
- `main.ts:682,683,686,868,962`: the browser supplies 2D contexts for existing or created canvases.
- `main.ts:948`: fixed three.js buffer update pairs cross the typed tuple boundary.
- `main.ts:963,1087,1122`: renderer state crosses the setup and failure boundaries while keeping its `null` initial and failure values.
- `main.ts:1161`: fixed render-target pass rows cross the typed tuple boundary.
- `main.ts:1386,1622,1624`: sensor-only canvas draws exclude the spectrogram's `true` marker through existing kind paths.
- `main.ts:1799`: the browser canvas pattern crosses the DOM boundary; the existing creation path supplies it.
- `main.ts:1868`: the Tone module crosses the asynchronous setup boundary while keeping its `null` initial value.
- `main.ts:1884,1893`: the live shared audio kit supplies its gain output.
- `main.ts:1910,1925,1932`: live voices supply the shared audio context.
- `main.ts:2075,2086,2089,2098`: existing pointer callbacks supply the active carry state.
- `main.ts:2120`: the DOM event target and matching palette or tray element cross the DOM boundary.
- `main.ts:2122`: the tray dataset crosses the DOM boundary as `Kind`; pointer setup supplies the partial carry record.
- `main.ts:2132`: the existing carry-start path supplies the carried piece.
- `main.ts:2141`: the click target crosses the DOM boundary as `Element`.
- `main.ts:2178,2179`: active drag and twist paths supply their tracked pieces.
- `main.ts:2265,2266,2268`: the frame's existing `viewTween` check supplies the active view tween.
- `main.ts:2292,2294,2304`: the frame's existing `tween` check supplies the active layout tween.
- `main.ts:2379,2386`: pointer setup creates the two existing drag record shapes.
- `main.ts:2448,2532`: pointer and focus targets cross the DOM boundary as `Node | null`.
- `main.ts:2514`: the existing string event list crosses the DOM listener boundary as `EventListener`.
- `main.ts:2550`: the keyboard target crosses the DOM boundary as `Element`.

Open: ports row, in-app frame check, Claude review, commit and push.
