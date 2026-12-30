---
# stimming-utrv
title: 'Window seat: the rocket stays visible to its end'
status: completed
type: bug
priority: normal
tags:
    - toy:window
created_at: 2026-12-23T06:45:06Z
updated_at: 2026-12-23T07:16:33Z
parent: stimming-ontp
blocked_by:
    - stimming-v1wd
---

One step from the first-wave review. Parent: `stimming-ontp`.

Tom: "it currently kind of disppears at the end of its anm -- not supposed to happen"

## Facts

From the parent bean, 2026-12-13 to 2026-12-14. Check the line numbers before use.

- Head and flame stop at `ROCKET_T` (75 s); the trail goes at 120 s (`window/src/main.ts:1256`, `1345`).
- Tom likes the rocket and the jellyfish: keep that look.
- Smoke colour by the hour is a separate row on the parent.

## Checklist

- [x] The engine cuts off, and the head coasts and dims out of frame
- [x] The trail stays, then fades slowly
- [x] The jellyfish looks the same as today
- [x] `docs/toys/window.md` follows the change
- [x] Tom's look (2026-12-23: "Looks right")

## Cause and fix (2026-12-23)

- At 75 s one test removed the head, the flame, the flare and the bell in one frame. At 120 s the trail went at 22% of its brightness.
- Now the thrust eases off in 1.2 s. The head becomes a dim point that coasts on at its last speed.
- The last bell stays behind, swells and thins away in about 25 s.
- The trail holds for 15 s, then fades to zero 150 s after cutoff. Then the sight ends.
- Before cutoff the path, flame and bell use the same numbers as before.
- `?event=rocket` now calls a new rocket every 240 s, so it does not cut the old trail.
- Seen in the pane at Dusk (58 s to about 110 s live; 79, 150 and 218 s held) and at Noon (79 s held).

## Summary of Changes

- The engine cuts off, the head coasts on as a dim point, and the last bell thins away.
- The trail hangs, then fades to zero before the sight ends.
