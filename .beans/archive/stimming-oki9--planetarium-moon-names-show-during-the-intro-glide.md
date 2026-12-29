---
# stimming-oki9
title: 'Planetarium: moon names show during the intro glide'
status: completed
type: bug
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T08:39:10Z
updated_at: 2026-12-14T20:12:14Z
parent: stimming-f492
---


Tom, 2026-12-07: 'take off moon labels during the probe intros'. Each visit glides in from far out, past the pull back, so the moons' names faded in during the intro.

## Checklist

- [x] Names off while a visit's intro glides in, and at boot before the glide
- [x] A hand pull back still shows them
- [x] Toy doc current
- [x] Committed and pushed

## Summary of Changes

main.ts: the points stay off while rig.cam.glide runs, and at boot till the glide starts (early). Checked on Saturn's boot glide in a hidden tab: hidden from z 2.5 down; a pull back to z 3.2 shows the names.
