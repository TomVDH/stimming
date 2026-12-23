---
# stimming-s2lh
title: 'Rose window: iron candle sconces on the piers'
status: in-progress
type: task
priority: normal
created_at: 2026-12-23T06:45:07Z
updated_at: 2026-12-23T22:34:38Z
parent: stimming-gkdu
blocked_by:
    - stimming-z5wo
---

One step from the first-wave review. Parent: `stimming-gkdu`.

## Facts

From the parent bean, 2026-12-13 to 2026-12-14. Check the line numbers before use.

- Tom asked for sconces. This bean makes the models only, unlit.

## Checklist

- [x] Iron sconces with candles on the piers
- [x] They look right from all three angles
- [x] Frame time measured before and after
- [x] `docs/toys/rosewindow.md` follows the change
- [ ] Tom's look

## Notes

- Frame time, without and with the sconces, best runs: light map 0.45 and 0.48 ms, only while the sun moves; stone pass at 1883 x 1168, 4.6 and 5.4 ms, once per view and size. A still frame costs the same.
- For the candles bean: the candle tops are at `candleTop()` above `SCY`, 0.32 m out from the shaft's face, `SCG` apart.
