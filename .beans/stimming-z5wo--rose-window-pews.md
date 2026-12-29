---
# stimming-z5wo
title: 'Rose window: pews'
status: completed
type: task
priority: normal
tags:
    - toy:rosewindow
created_at: 2026-12-23T06:45:06Z
updated_at: 2026-12-23T22:29:14Z
parent: stimming-gkdu
blocked_by:
    - stimming-qnvc
---

One step from the first-wave review. Parent: `stimming-gkdu`.

## Facts

From the parent bean, 2026-12-13 to 2026-12-14. Check the line numbers before use.

- Tom asked for church furniture. His answer: benches (pews), sconces and similar.

## Checklist

- [x] Two blocks of oak benches down the nave
- [x] The benches take the light and shadow that the scene has today
- [x] They look right from all three angles (the side aisle shows none)
- [x] Frame time measured before and after
- [x] `docs/toys/rosewindow.md` follows the change
- [x] Tom's look (2026-12-23: "Looks right")

## Notes

- Frame time, without and with the benches: light map 0.6 to 0.7 ms and 0.7 to 0.9 ms, only while the sun moves; stone pass at 1883 x 1168, 3.3 to 3.7 ms and 4.8 ms, once per view and size. A still frame costs the same.
- No bench is in the side aisle view: the eye stands beside the first row and looks to the rose.
- A repeated distance field needs a bound to the next row. Without it, rays step over the thin backs and leave holes.

## Summary of Changes

Two blocks of 11 oak benches in the nave's distance field, with an aisle between them. The floor before the first row stays open for the noon patch.
