---
# stimming-hthe
title: 'Mechelen: people wait too long at the crossings'
status: completed
type: bug
priority: normal
tags:
    - toy:transit
created_at: 2026-12-28T02:11:28Z
updated_at: 2026-12-28T02:17:12Z
parent: stimming-oz7v
---

Tom, 2026-12-27: "Yes, fix the waits".

Somebody waited up to 147 s to cross. The causes, each seen in a trace:

- [x] A vehicle that stood right at the line held the people, and others held the vehicle. People walk before it now
- [x] A bendy bus at its stop had its tail a metre too near to a crossing by the count, so nobody crossed for minutes. The rear counts as clear sooner
- [x] Buses waited long at the end of the slanted road, with others on the crossing behind them. The lane lets one in after 8 s
- [x] Two buses that took the same lane at once blocked each other for good. The one that joins claims the lane first
- [x] A bus left its stop by the count, and then people stopped it. Now it tells the people first

| Twelve runs of 240 s | Before | After |
|---|---|---|
| Plain hour: waits over 90 s, longest | 41, 116 s | 0, 74 s |
| Rush hour: waits over 90 s, longest | 79, 140 s | 0, 84 s |

The buses drive about 8% less far in the plain hour and 14% less in the rush hour. `transit/src/crossings.ts` is shared with Brussels: its tests pass, and its waits are about the same.

- [x] Tom looks (2026-12-27: "Yes, finished", asked whether Mechelen is finished for now)

## Summary of Changes

`transit/src/crossings.ts`, `sight.ts` and `mechelen/buses.ts`. Commit 45eb1cc26.
