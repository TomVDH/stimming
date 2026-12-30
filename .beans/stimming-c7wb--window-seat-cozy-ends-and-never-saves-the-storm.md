---
# stimming-c7wb
title: 'Window seat: Cozy ends, and never saves the storm'
status: completed
type: bug
priority: normal
tags:
    - toy:window
created_at: 2026-12-23T06:45:05Z
updated_at: 2026-12-23T06:52:04Z
parent: stimming-ontp
---

One step from the first-wave review. Parent: `stimming-ontp`.

Tom: "the cozy flight lets off after a while -- it currently stays forever and even on reload"

## Facts

From the parent bean, 2026-12-13 to 2026-12-14. Check the line numbers before use.

- Cozy saves storm 1 to `localStorage` and never resets `stormTarget` (`window/src/main.ts:1082-1090`).

## Checklist

- [x] Cozy ends by itself after a while
- [x] The storm returns to its value from before Cozy
- [x] Cozy never writes the saved storm; a reload during Cozy keeps the earlier value
- [x] `docs/toys/window.md` follows the change

## Summary of Changes

- Cozy keeps the storm from before it, and gives it back after 40 s of flight time.
- Cozy no longer writes the saved storm. A reload during Cozy opens with the earlier value.
- A move of the Storm slider ends Cozy's hold; the new value stays.
- The 40 s run on the toy's own clock. That clock runs slow under 20 frames a second.
