---
# stimming-v1wd
title: 'Window seat: the wing light holds a fixed beam'
status: todo
type: bug
created_at: 2026-12-23T06:45:05Z
updated_at: 2026-12-23T06:45:05Z
parent: stimming-ontp
blocked_by:
    - stimming-dqjy
---

One step from the first-wave review. Parent: `stimming-ontp`.

Tom: "the wing light is strange and follows the cursor"

## Facts

From the parent bean, 2026-12-13 to 2026-12-14. Check the line numbers before use.

- Tom's answer: no cursor follow, realism.
- The beam reads as fixed in plane space (`window/src/main.ts:587`, `1789-1790`). The code read did not find a cursor follow: look in the pane first.

## Checklist

- [ ] See the fault in the pane and name its cause
- [ ] The beam stays fixed to the wing while the view moves
- [ ] The beam looks real in clear air, cloud and fog
- [ ] `docs/toys/window.md` follows the change
- [ ] Tom's look
