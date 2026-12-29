---
# stimming-v1wd
title: 'Window seat: the wing light holds a fixed beam'
status: completed
type: bug
priority: normal
tags:
    - toy:window
created_at: 2026-12-23T06:45:05Z
updated_at: 2026-12-23T07:06:42Z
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

- [x] See the fault in the pane and name its cause
- [x] The beam stays fixed to the wing while the view moves
- [x] The beam looks real in clear air, cloud and fog
- [x] `docs/toys/window.md` follows the change
- [x] Tom's look (2026-12-23: "Looks right")

## Cause and fix (2026-12-23)

- The wing pass draws from the seat's origin. The glass pass drew the beam from the moving eye, so the beam slid off the wing.
- At 2048 x 1536 the slide was 40 px at rest, 45 px at full cursor right, 131 px at full drag right, and 299 px with lean in.
- The drops and mist in the beam were fixed to the screen, so they slid over the wing with each cursor move.
- Now the beam uses the wing's origin. The drops and mist hang from a point 14 m down the beam.
- Seen in clear air, Storm 0.8 and `?fog=0.45`; the clear view also at 375 x 812 and 812 x 375.
- The bright spot on the leading edge at Midnight also shows with the light off. It is not the wing light.

## Summary of Changes

- The beam uses the same origin as the wing, so it no longer slides when the view moves.
- The drops and mist hang from the beam, not from the screen.
