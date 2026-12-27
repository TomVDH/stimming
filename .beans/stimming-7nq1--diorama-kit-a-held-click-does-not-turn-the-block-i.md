---
# stimming-7nq1
title: 'Diorama kit: a held click does not turn the block in the browser pane'
status: completed
type: bug
priority: normal
created_at: 2026-12-27T00:49:48Z
updated_at: 2026-12-27T01:02:10Z
parent: stimming-oz7v
---

Tom, 2026-12-26: "cnt pan the camrra whiel click holding again".

- [x] A drag starts from mousedown too, when no pointerdown comes
- [x] Test
- [x] Tom drags (2026-12-26: "Yes, build cyclists")

The likely cause: the pane counts the right button as held, so the left press comes as mousedown only. Tom's own events were not caught. The same fault was seen in the car viewer on 2026-12-25.

## Summary of Changes

`shared/diorama/input.ts` starts and ends a drag from mousedown and mouseup too, when a mouse sends no pointerdown. Commit e150eeb4c.
