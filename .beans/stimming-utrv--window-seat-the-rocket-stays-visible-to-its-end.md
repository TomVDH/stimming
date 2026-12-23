---
# stimming-utrv
title: 'Window seat: the rocket stays visible to its end'
status: todo
type: bug
created_at: 2026-12-23T06:45:06Z
updated_at: 2026-12-23T06:45:06Z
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

- [ ] The engine cuts off, and the head coasts and dims out of frame
- [ ] The trail stays, then fades slowly
- [ ] The jellyfish looks the same as today
- [ ] `docs/toys/window.md` follows the change
- [ ] Tom's look
