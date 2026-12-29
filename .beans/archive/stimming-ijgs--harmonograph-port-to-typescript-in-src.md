---
# stimming-ijgs
title: 'Harmonograph: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:harmono
created_at: 2026-12-07T09:07:57Z
updated_at: 2026-12-14T20:09:42Z
parent: stimming-3s8z
---


Tom (2026-12-07): 'get the kimis on porting smaller toys'.

- [x] Inline module in harmono/index.html to harmono/src/main.ts; index.html loads ./dist/main.js
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in harmono
- [x] Frame check, commit and push (Claude)

## Report

- Source files: 1. Strict errors fixed. No `any`, `let x!: T`, or new guards.
- Compare: `SAME 1087 lines`; diff empty. Build passed. Full check reports 0 harmono errors; unrelated planetarium errors remain.
- `as KeyboardEvent` at line 135 and `as PointerEvent` at lines 137, 901, 903: DOM event boundaries.
- `as HTMLElement` at lines 914 and 918: DOM event target boundaries.
- `as Layout` at line 328: empty setup object receives layout fields in `layout()`.
- DOM `!`: line 2 stage and canvas; lines 349, 357, 369 canvas contexts; line 364 repeat pattern; line 1017 failure element. The page and canvas APIs guarantee these values.
- Audio `!`: line 96 output; lines 101 and 110 context; line 130 context in guarded timeout. Audio setup and guards guarantee these values.
- Drawing `!`: lines 378, 427, 428, 452, 560, 663, 701, 718, 723, 735. Build and boot setup guarantee sheets, contexts, and background.
- State `!`: lines 632, 653 automatic swing; lines 688, 690 fade. Callers guarantee these states.
- Observer `!`: line 958. The observer callback supplies its first entry.
- `satisfies` at line 44 preserves three-number colour tuples without a cast.
- Frame check, commit and push remain for Claude.
