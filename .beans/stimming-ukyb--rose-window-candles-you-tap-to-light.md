---
# stimming-ukyb
title: 'Rose window: candles you tap to light'
status: completed
type: task
priority: normal
tags:
    - toy:rosewindow
created_at: 2026-12-23T06:45:07Z
updated_at: 2026-12-23T22:45:30Z
parent: stimming-gkdu
blocked_by:
    - stimming-s2lh
---

One step from the first-wave review. Parent: `stimming-gkdu`.

## Facts

From the parent bean, 2026-12-13 to 2026-12-14. Check the line numbers before use.

- Tom's answer on interaction: candles. Moving the sun exists already.

## Checklist

- [x] Tap a sconce or a candle stand to light it, and tap again to put it out
- [x] Warm point light with a flicker
- [x] A Candles action in the bar
- [x] No idle work when all candles are out; calm flicker for reduced motion
- [x] Frame time measured with all candles lit
- [x] `docs/toys/rosewindow.md` follows the change
- [x] Tom's look (2026-12-23: "Looks right")

## Notes

- All 12 sconces lit add 0.5 ms a frame (1.9 to 2.4 ms GPU at 1158 x 1820, lowest detail).
- Lighting a sconce bakes its light once, about 2 to 3 ms each. A view change with all lit takes about 28 ms more, during the dark cut.
- 60 s after the last input the flames settle and the loop sleeps, lit or not.
- Reduced motion: steady flames, no fade, and no loop.

## Summary of Changes

A tap on a sconce lights its three candles or puts them out. A Candles action (C) does all of them. Each sconce's light and shadow bakes once per view; the flicker scales it each frame.
