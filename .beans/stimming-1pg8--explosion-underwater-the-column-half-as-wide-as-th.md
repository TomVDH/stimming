---
# stimming-1pg8
title: 'Explosion, underwater: the column half as wide, as the Baker test shows'
status: completed
type: task
priority: normal
created_at: 2026-12-25T18:32:06Z
updated_at: 2026-12-25T18:48:35Z
parent: stimming-sluc
---

Tom, 2026-12-25, on the one change that stimming-pdg1 proposed: 'Yes, underwater'.

The column is 640 to 670 m in radius; Glasstone 2.68 gives 305 m. The cloud (about 1000 m), its top (2.9 km) and the surge stay as they are. Underwater only, in `shared/explosion-drive.ts`. Desert and Ocean do not change.

- [x] Measure the present column, cloud, top and surge
- [x] Halve the column
- [x] Measure again: cloud, top and surge hold
- [x] Look at it on the card, before and after
- [x] Type check and tests
- [x] Tom looks: 'Yes', 2026-12-25

## Result

Radii in metres, at 70 % yield. Read from the gas; one cell is 56 m.

| | Before | After | Paper (Glasstone 2.68 to 2.73) |
|---|---|---|---|
| Column, narrowest at 16 to 40 s | 420 to 670 | 336 to 364 | 305 |
| Cloud, 16 to 55 s | 950 to 1040 | 1010 to 1090 | 915 |
| Cloud top | 2860 | 2860 | nearly 3050 |
| Surge at 40 s and 85 s | 1540, 1990 | 1430, 1820 | 2800 at 4 min |

- A thin column alone gave a cloud of 590 m. So its crown now curls out to three radii, in `sources-tsl.ts` and in `explosion.ts`, its WebGL2 twin.
- Less water falls, so the surge shrank by a quarter. The falling water now pushes it out, with the dust and push that the drive has.
- Only the underwater kind uses the column. Desert reads the same top as before at 17 s.
- Seen as stills on the card: WebGPU and WebGL2. Live motion is not judged.
- After about 55 s on the shot clock the cloud breaks into tufts; before, it was still solid.

## Summary of Changes

The underwater column is half as wide, its crown curls out to keep the cloud, and the falling water drives the surge. In `shared/explosion-drive.ts`, `shared/sources-tsl.ts` and `shared/explosion.ts` (28050f1df).
