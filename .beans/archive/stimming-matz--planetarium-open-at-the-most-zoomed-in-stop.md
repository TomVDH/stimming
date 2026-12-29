---
# stimming-matz
title: 'Planetarium: open at the most zoomed-in stop'
status: completed
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T03:13:37Z
updated_at: 2026-12-14T20:09:06Z
parent: stimming-f492
---


Tom, 2026-12-06: 'default max zoom in for planetarium for now -- adjust on the bar'.

- [x] The boot glide and the reduced-motion start land on z 0 (HOME in zoom.ts)
- [x] The rail's mark shows the landing at its left end

## Summary of Changes

zoom.ts gains HOME = 0; rig.ts starts there under reduced motion and glides in to it. The card still plays only on the full view, so it does not play at start-up. Checked in a hidden tab: the boot lands at z 0 and the rail mark stands at 0 %.
