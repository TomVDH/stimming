---
# stimming-t3zd
title: 'Volcano: dread, the sky goes blood red'
status: completed
type: task
priority: normal
tags:
    - toy:volcano
created_at: 2026-12-25T11:29:10Z
updated_at: 2026-12-25T11:42:06Z
parent: stimming-xexs
---

Step 1 of docs/plans/volcano-krakatoa.md, and step 4 of volcano-hands.md. Tom, 2026-12-25: 'Yes, swallow it' (yes to the design; the ash swallows the village).

- [x] Each long hold adds a third of dread; it fades over 4 quiet minutes; Reset clears it
- [x] The low sky, the haze and the clouds go blood red with it, at every hour
- [x] Fine ash falls ahead of the camera
- [x] At full dread the cracks do not heal, and one glowing line stands down the old scar
- [x] A Dev slider sets it
- [x] Seen at each third, evening, day and night; frame cost measured
- [x] Tom's look: 'Yes, next: break it' (2026-12-25)

## State, 2026-12-25

`W.dread` fills by 0.34 for a hold of about 7 s or longer (less for a shorter one past 2.5 s); `W.gloom` follows it in some 4 s and drives the picture: `dreaded()` in `day.js`, the haze, the ash (`rain.js` with `ash: true`, on the shared drops), and `lastLine()`. The toy stays awake while the red fades.

At full dread nothing breaks yet: that is steps 2 and 3 of the Krakatoa design.

Cost: the scene pass 2.9 ms at full dread, 2.7 without (lower quartile, 1041 x 1056). Seen in stills at 0.34, 0.5, 0.68 and 1; at 10, 17.6, 19.3 and 23.5 h; and with a blast in it.

## Summary of Changes

Long holds fill `W.dread`; the hour's colours, the haze, falling ash and the last line down the scar follow it.
