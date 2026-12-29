---
# stimming-qso4
title: 'Lichtenberg burn: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:lichtenberg
created_at: 2026-12-07T21:08:23Z
updated_at: 2026-12-14T20:07:58Z
parent: stimming-3s8z
---


Tom (2026-12-07): "delegate to the kimis for the continued port of our smaller toys".

- [x] Inline module in lichtenberg/index.html to lichtenberg/src/main.ts; index.html loads ./dist/main.js
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in lichtenberg
- [x] Frame check in the in-app pane (2026-12-09: clean console, canvas renders)

## Report

- `inlinecmp.mjs lichtenberg`: `SAME 1399 lines`, 0 diffs.
- `npx tsc -p lichtenberg/tsconfig.json --noEmit`: exit 0, 0 errors.
- `as` at line 5: DOM lookup for the page's guaranteed stage element.
- `as` at line 54: DOM load listener adapts a void promise resolver.
- `as` at lines 717 to 719: WebGL target union selects pair branches or target resources in `free`.
- `as` at lines 722 and 723: WebGL target union selects pair branches or target resources in `wipe`.
- `let markReady!: () => void` at line 52: the promise executor assigns the resolver during setup.
- `null!` at lines 73, 74, and 76 to 78: `grid` allocates typed arrays before use.
- `null!` at line 134 and lines 1163, 1245, 1257, and 1273: null is the runtime empty-burn sentinel.
- `null!` at lines 630 and 631: `initGL` and allocation functions install WebGL state before rendering.
- `!` at lines 635, 640, 650, 656, 675 to 677, 682, 683, 698, and 706: WebGL creation and active-uniform lookups succeed on the supported boot path; context creation retains its existing guard.
- `!` twice at line 256: the arc path assigns `B.hit` immediately before reading it.
- `!` twice at line 909: `oldArc` guarantees `arcOld` in this rendering branch.
- `!` at lines 1020, 1024, 1040, and 1049: the live audio kit provides its output node.
- `!` at line 1293: the page's HTML guarantees the failure element.
- Guards: none added. Existing runtime guards remain unchanged.
- Open: frame check in the in-app pane.

## Summary of Changes

Closed after the cheap QA sweep: npm run build passed, the in-app pane loaded the toy with a clean console and a rendered canvas.
