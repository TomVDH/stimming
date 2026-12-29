---
# stimming-jcyn
title: 'Bubble wand: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:bubbles
created_at: 2026-12-07T21:08:23Z
updated_at: 2026-12-14T20:12:35Z
parent: stimming-3s8z
---


Tom (2026-12-07): "delegate to the kimis for the continued port of our smaller toys".

- [x] Main inline module in bubbles/index.html to bubbles/src/main.ts; short intro script stays inline; index.html loads ./dist/main.js
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in bubbles
- [x] Frame check in the in-app pane (2026-12-09: clean console, canvas renders)

## Report

- `npx tsc -p bubbles/tsconfig.json --noEmit`: 0 errors.
- `inlinecmp.mjs bubbles`: `SAME 1364 lines`, 0 diffs. Build not run by instruction.
- No `any`, suppression comments, new guards, new `instanceof`, or kind filters.
- No `let x!: T` declarations.
- DOM `!`: line 19 air panel; line 1130 failure element. The page guarantees both elements.
- Observer `!`: line 1125 first entry. The observer callback supplies this entry.
- `null!`: lines 37 and 38 audio state; line 153 Three.js namespace, quaternion, and vectors; lines 912 to 915 renderer, scenes, targets, materials, groups, uniforms, and attributes; line 1210 LOD mesh. Setup assigns each before use while runtime initial values stay `null`.
- `as KeyboardEvent`: line 96 key event boundary.
- `as PointerEvent`: line 98 pointer event boundary.
- `as RGB`: line 864 mapped colour result; line 877 spectral reduction result. Both arrays contain exactly three numbers and feed three-argument APIs.
- `as Mesh<BufferGeometry, ShaderMaterial>`: line 949 Three.js scene child boundary. `paintBack()` targets the shader quad added to that scene.
- Frame check remains open.

## Summary of Changes

Closed after the cheap QA sweep: npm run build passed, the in-app pane loaded the toy with a clean console and a rendered canvas.
