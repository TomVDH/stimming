---
# stimming-rlf7
title: 'Snow globe: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:snow
created_at: 2026-12-07T20:45:52Z
updated_at: 2026-12-14T20:07:05Z
parent: stimming-3s8z
---


Tom (2026-12-07): "delegate to the kimis for the continued port of our smaller toys".

- [x] Main inline module in snow/index.html to snow/src/main.ts; short intro script stays inline; index.html loads ./dist/main.js
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in snow
- [x] Frame check in the in-app pane (2026-12-09: clean console, canvas renders)

## Report

- `npx tsc -p snow/tsconfig.json --noEmit`: 0 errors.
- `inlinecmp.mjs snow`: `SAME 1229 lines`, 0 diffs. Build not run by instruction.
- No `any`, suppression comments, new guards, new `instanceof`, or kind filters.
- DOM `!`: line 17 stage lookup; line 719 canvas context; line 1137 failure element. The page and canvas API guarantee these values.
- Observer `!`: line 1132 first entry. The observer callback supplies this entry.
- Tree `!`: line 277 `T.t` and `T.y`; lines 926, 928, 929, 931 setup tree fields. Initialization at line 269 guarantees these fields.
- `null!`: line 72 audio context, output, noise, and slosh; line 148 first oscillator; lines 703 and 704 Three.js scene objects; line 708 quaternion and vectors; line 876 rounded-box constructor; line 1060 pointer-down state. Setup assigns each before use while runtime initial values stay `null`.
- `let x!: T`: line 405 `x` and `z`. The seeding loop assigns both before use.
- `as KeyboardEvent`: line 116 key event boundary.
- `as PointerEvent`: lines 118 and 1085 pointer event boundaries.
- `as HTMLElement`: lines 1104 and 1107 keyboard event target boundaries.
- `as SceneMesh`: line 755, two assertions at the Three.js scene traversal boundary. Studio traversal adds only meshes.
- `as Vector3 & Vector2`: line 995 drawing-buffer API boundary. The existing `Vector3` supplies the `x` and `y` values the method writes.
- Frame check remains open.

## Summary of Changes

Closed after the cheap QA sweep: npm run build passed, the in-app pane loaded the toy with a clean console and a rendered canvas.
