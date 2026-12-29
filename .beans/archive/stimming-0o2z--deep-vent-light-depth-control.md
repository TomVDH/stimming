---
# stimming-0o2z
title: 'Deep vent: light depth control'
status: completed
type: task
priority: normal
tags:
    - toy:deepvent
created_at: 2026-12-07T03:55:12Z
updated_at: 2026-12-14T20:12:15Z
---


Tom, 2026-12-06: 'how can i make the light go behind the vent', then 'Yes, build depth'.
The lure moves on a fixed plane in front of the chimney. Add a depth axis: wheel, pinch, W and S. The light rides the same spring in depth.

- [x] Depth state on the lure, with the spring
- [x] Wheel, pinch, W and S
- [x] Sound pan and the home key use the depth
- [x] Help rows and aria label
- [x] Check in the pane: behind the vent, shafts, console clean, frame time
- [x] Tom's look
- [x] Toy doc, commit and push

## Summary of Changes

- The lure has a depth axis, z -3 to 3, on the same spring as x and y.
- Scroll and trackpad pinch move it on the view ray; touch pinch and W and S do the same.
- It keeps 0.45 m from the rock (a JS copy of the smooth ventBody). A blocked path aims 50 degrees round the chimney axis; a depth step into the rock carries on to its far side. A lure held on the rock for 1.2 s stops there, so the loop can sleep.
- Path test in Node: 8 front-to-back and back-to-front cases settle in 2.6 to 2.9 s; none sticks.
- Hidden test tab: 19.9 ms at home, 26.9 ms behind the chimney centre.
- Help: 2 rows (8 now); key strip: scroll. Sound pans and R use the depth. Tom: 'Commit the working tree changes'.
