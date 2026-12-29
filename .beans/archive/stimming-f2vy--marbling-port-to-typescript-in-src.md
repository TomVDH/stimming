---
# stimming-f2vy
title: 'Marbling: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:marble
created_at: 2026-12-07T21:54:43Z
updated_at: 2026-12-14T20:10:43Z
parent: stimming-3s8z
---


Tom (2026-12-07): "keep passing typescript port chats to kimi pls".

- [x] Main inline module in marble/index.html to marble/src/main.ts; short intro script stays inline; index.html loads ./dist/main.js
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in marble
- [x] Frame check in the in-app pane (2026-12-09: clean console, canvas renders)

## Report

- `npx tsc -p marble/tsconfig.json --noEmit`: 0 errors.
- `inlinecmp.mjs marble`: `SAME 1441 lines`, 0 diffs. Build not run by instruction.
- No `any`, suppression comments, new guards, new `instanceof`, or kind filters.
- No `let x!: T` declarations.
- DOM `!`: line 13 stage and canvas; line 804 WebGL context; line 1344 failure element. The page and existing failure guard guarantee these values.
- WebGL `!`: lines 772, 777, 787, 792, 832, 839, 846 shader, program, uniform, texture, framebuffer, and vertex-array creation. These indices and WebGL creation paths guarantee values.
- Cleanup `!`: line 859 texture and line 860 framebuffer. The existing `t.r` branch leaves a single target with both fields.
- Observer `!`: line 1369 first entry. The observer callback supplies this entry.
- Print `!`: line 1132 `sheet.dx`. `stepSheet()` initializes it before rendering.
- `null!`: line 65 audio state; lines 764 and 765 WebGL programs, formats, targets, and pairs; line 835 context-reset targets. Setup or allocation assigns each before use while runtime values stay `null`.
- `as KeyboardEvent`: line 109 key event boundary.
- `as PointerEvent`: lines 111, 1177, and 1179 pointer event boundaries.
- `as HTMLElement`: lines 1230 and 1235 keyboard event target boundaries.
- `as Stroke`: line 279 stroke setup record. `strokeAt()` assigns its four position fields immediately after creation and before use.
- Frame check remains open.

## Summary of Changes

Closed after the cheap QA sweep: npm run build passed, the in-app pane loaded the toy with a clean console and a rendered canvas.
