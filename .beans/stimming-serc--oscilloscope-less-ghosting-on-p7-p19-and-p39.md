---
# stimming-serc
title: 'Oscilloscope: less ghosting on P7, P19 and P39'
status: completed
type: task
priority: normal
tags:
    - toy:scope
created_at: 2026-12-23T06:45:06Z
updated_at: 2026-12-23T21:17:39Z
parent: stimming-hwu3
blocked_by:
    - stimming-1ccq
---

One step from the first-wave review. Parent: `stimming-hwu3`.

Tom: "reduce ghosting on some crt filter colours -- current teal is standard"

## Facts

From the parent bean, 2026-12-13 to 2026-12-14. Check the line numbers before use.

- Slow tails: P7 Radar 1.5, P19 Orange 2, P39 Long 2.5, Teal 1.2. `GHOST_K` is 0.35 for every phosphor (`scope/src/main.ts:1747-1760`, `2413`).
- The shared CRT tube is `stimming-x4ee`. The phosphor presets stay in the toy.

## Checklist

- [x] Shorter slow tails on P7, P19 and P39
- [x] Each phosphor has its own ghost share
- [x] Teal looks the same as today
- [x] Tom's look (2026-12-23: "Looks right")

## Notes

| Phosphor | Slow tail | Slow share | Ghost share |
|---|---|---|---|
| P7 Radar | 1.5 to 0.9 | 0.05 | 0.35 to 0.2 |
| P19 Orange | 2 to 1 | 0.2 to 0.16 | 0.35 to 0.2 |
| P39 Long | 2.5 to 1.2 | 0.25 to 0.18 | 0.35 to 0.25 |

The other seven keep their values and the 0.35 ghost share.

## Summary of Changes

P7, P19 and P39 have shorter, fainter slow tails. Each phosphor has its own ghost share. No slow tail outlasts Teal's.
