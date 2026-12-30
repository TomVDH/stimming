---
# stimming-f9oy
title: 'Rose window: the candle order lights the whole window'
status: completed
type: task
priority: normal
tags:
    - toy:rosewindow
created_at: 2026-12-23T23:06:37Z
updated_at: 2026-12-24T03:37:24Z
parent: stimming-gkdu
---

Tom picked this easter egg on 2026-12-23 ("Moon and candle order").

## Checklist

- [x] Light the candles one by one from the back to the rose, and the window glows from inside for a few seconds
- [x] The Candles action does not set it off
- [x] Reduced motion, sleep and the three views checked
- [x] `docs/toys/rosewindow.md` follows the change
- [x] Tom's look: "Looks right" (2026-12-23)

## Summary of Changes

- Sconces lit row by row, from the back row in view to the rose, make the window glow by itself for about eight seconds.
- The order follows the rows in reach: three on a wide gallery, two on a narrow stage. One row makes no order.
- The light spreads from the heart of the glass to its rim. With reduced motion the whole window fades in.
- The Candles action does not set it off.
- Tests: `tests/rosewindow-candles.test.mjs`.
