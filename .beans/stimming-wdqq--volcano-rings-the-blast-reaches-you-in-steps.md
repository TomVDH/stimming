---
# stimming-wdqq
title: 'Volcano: rings, the blast reaches you in steps'
status: completed
type: task
priority: normal
tags:
    - toy:volcano
created_at: 2026-12-25T10:44:04Z
updated_at: 2026-12-25T10:53:33Z
parent: stimming-xexs
---

Step 1 of docs/plans/volcano-hands.md. Tom, 2026-12-25: 'Yes, start with rings'.

- [x] One clock: the front runs at the speed of sound; the boom's shake lands again
- [x] The clear shell, in place of the screen ripple
- [x] The dust ring down the slopes
- [x] The white ring of mist at the summit cloud
- [x] The gap that runs out through the clouds
- [x] Thin mist rings on the ash
- [x] Seen from 0 to 45 s; frame cost measured
- [x] Tom's look: 'Yes, next: long hold' (2026-12-25)

## State, 2026-12-25

`volcano/rings.js` holds the clock (`ringsAt()`), the Dev group Rings and the GLSL for the mist and the cloud rings. The shake of the boom had been lost since the toy went to true scale: the ring was dropped after 9 s, and the boom needs 25 s. It lands again.

Cost of the cloud pass at 449 x 455 on a shared GPU, lower quartile: 3.9 ms with rings and 3.5 ms without at 3 s, 4.3 and 3.8 at 8 s. The mist on the ash adds nothing measurable.

Seen in stills at 2, 3.6, 5, 8, 10, 13, 15, 21, 27, 34 and 47 s, at 19.3, 14, 8 and 23 h, in a storm of 0.4, and with two blasts at once. The pane was hidden, so not in motion.

## Summary of Changes

One clock (`volcano/rings.js`) drives a clear shell, a mist ring, a dust ring and rings through the clouds; the boom shakes the picture at 25 s.
