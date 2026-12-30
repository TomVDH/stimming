---
# stimming-1ccq
title: 'Oscilloscope: hint text on the left of the viewport'
status: completed
type: task
priority: normal
tags:
    - toy:scope
created_at: 2026-12-23T06:45:06Z
updated_at: 2026-12-23T21:12:26Z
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

- [x] All hints sit on the left of the viewport
- [x] No hint covers the trace, the screen tags or the bar
- [x] Checked at 1280 px, 375 x 812 and 812 x 375
- [x] Tom's look (2026-12-23: "Looks right")

## Notes

- `scope/src/ui/hints.ts` places the gesture hint and the codeword list; `scope/src/hud.ts` draws them.
- With no room beside the face, the codewords go under it.
- The Shift and scroll nudge belongs to the shared shell. It stays at the bottom centre.

## Summary of Changes

The gesture hints sit under the Spin tag on the left. The codeword list runs down the left edge, in columns on a short screen, and under the face on an upright phone.
