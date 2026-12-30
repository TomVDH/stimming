---
# stimming-nymq
title: 'Oscilloscope: Option and scroll lowers the other voices'
status: completed
type: task
priority: normal
tags:
    - toy:scope
created_at: 2026-12-23T06:45:06Z
updated_at: 2026-12-23T21:41:18Z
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

- [x] Option and scroll lowers every voice except the hovered one
- [x] Scroll without Option works as before
- [x] The help list has a row for it
- [x] Tom listens (2026-12-23: "ok")

## Notes

- Tom, 2026-12-23: "Use Option instead". Shift and scroll stays with the page.
- The other voices scale by one factor, so their balance holds. Scrolling back up restores the mix.
- A plain scroll on a voice makes the present levels the new mix.
- The code is in `scope/src/tape/volume.ts`.

## Summary of Changes

In a song, Option and scroll on a voice lowers every other voice, and scrolling back restores the mix. The help list has a row for it.
