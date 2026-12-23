---
# stimming-1ccq
title: 'Oscilloscope: hint text on the left of the viewport'
status: todo
type: task
created_at: 2026-12-23T06:45:06Z
updated_at: 2026-12-23T06:45:06Z
parent: stimming-hwu3
blocked_by:
    - stimming-m8tc
---

One step from the first-wave review. Parent: `stimming-hwu3`.

Tom: "move hint text to left side of viewport"

## Facts

From the parent bean, 2026-12-13 to 2026-12-14. Check the line numbers before use.

- The hints are drawn on the canvas, one per gesture until used (`scope/src/main.ts`).

## Checklist

- [ ] All hints sit on the left of the viewport
- [ ] No hint covers the trace, the screen tags or the bar
- [ ] Checked at 1280 px, 375 x 812 and 812 x 375
- [ ] Tom's look
