---
# stimming-m8tc
title: 'Oscilloscope: bar order'
status: completed
type: task
priority: normal
tags:
    - toy:scope
created_at: 2026-12-23T06:45:06Z
updated_at: 2026-12-23T12:06:01Z
parent: stimming-hwu3
---

One step from the first-wave review. Parent: `stimming-hwu3`.

## Facts

From the parent bean, 2026-12-13 to 2026-12-14. Check the line numbers before use.

- Tom, 2026-12-14: the Order row in `docs/plans/bar-v3.md`.
- The bar: `scope/src/main.ts:72-92`.

## Checklist

- [x] Mode comes first
- [x] Shuffle, Clear and Reset come last before the //
- [x] Reset shows the arrow icon
- [x] Checked at 1280 px, 375 x 812 and 812 x 375

## Summary of Changes

The bar reads: Mode, Pitch, Shuffle, Clear, Reset. Shuffle and Clear moved from the left of the Pitch slider to its right. Reset is new on the bar and also stays in Settings. Reset has no key: R is a letter in many song codewords.
