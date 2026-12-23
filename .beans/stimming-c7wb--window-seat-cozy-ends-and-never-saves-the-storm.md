---
# stimming-c7wb
title: 'Window seat: Cozy ends, and never saves the storm'
status: todo
type: bug
created_at: 2026-12-23T06:45:05Z
updated_at: 2026-12-23T06:45:05Z
parent: stimming-ontp
---

One step from the first-wave review. Parent: `stimming-ontp`.

Tom: "the cozy flight lets off after a while -- it currently stays forever and even on reload"

## Facts

From the parent bean, 2026-12-13 to 2026-12-14. Check the line numbers before use.

- Cozy saves storm 1 to `localStorage` and never resets `stormTarget` (`window/src/main.ts:1082-1090`).

## Checklist

- [ ] Cozy ends by itself after a while
- [ ] The storm returns to its value from before Cozy
- [ ] Cozy never writes the saved storm; a reload during Cozy keeps the earlier value
- [ ] `docs/toys/window.md` follows the change
