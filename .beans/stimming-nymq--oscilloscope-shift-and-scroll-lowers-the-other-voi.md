---
# stimming-nymq
title: 'Oscilloscope: Shift and scroll lowers the other voices'
status: in-progress
type: task
priority: normal
created_at: 2026-12-23T06:45:06Z
updated_at: 2026-12-23T21:29:26Z
parent: stimming-hwu3
blocked_by:
    - stimming-rqhy
---

One step from the first-wave review. Parent: `stimming-hwu3`.

Tom: "when holding shift and scroll / volume setting you will lower all volumes down except for the one we're hovering on"

## Facts

From the parent bean, 2026-12-13 to 2026-12-14. Check the line numbers before use.

- In a song, the wheel sets the volume of one mini or the main today.

- `shared/heavyscroll.js` takes every Shift turn for the page, before a toy hears it (Tom, 2026-12-13: "one size fits all"). So this task needs a shared exception, with its own bean and Tom's yes, or a different key.

## Checklist

- [ ] Shift and scroll lowers every voice except the hovered one
- [ ] Scroll without Shift works as before
- [ ] The help list has a row for it
- [ ] Tom listens
