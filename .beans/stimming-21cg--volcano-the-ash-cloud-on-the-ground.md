---
# stimming-21cg
title: 'Volcano: the ash cloud on the ground'
status: in-progress
type: task
tags:
    - toy:volcano
created_at: 2026-12-25T12:27:17Z
updated_at: 2026-12-25T12:27:17Z
parent: stimming-xexs
---

Step 5 of docs/plans/volcano-krakatoa.md. Tom, 2026-12-25: 'Yes, next: ash cloud'.

- [x] After the slide an ash cloud runs down over the rubble and out on the plain, at up to 100 m/s
- [x] It stops before the village; the village's end is step 6
- [x] The sky, the vent and the bolts light it; it hides what stands behind it
- [x] Reset clears it; reduced motion shows it settled or not at all
- [x] The Dev sheet has its rows
- [x] Frame cost measured; seen at dusk and by day; tests pass; docs true
- [ ] Tom's look

## Notes

- Frame cost at 80 s and 1345 px wide: 21.9 ms with it, 20.1 ms without it.
- Live at 1512 px wide on a busy Mac in Low Power Mode: about 40 fps with it and 35 without it, so the cloud's cost is lost in the noise there.
- Reduced motion shows no ash cloud. Seen at dusk to 4.5 min, and by day.
- The slide's dust now clears by 84 s (was 115 s), so the ash cloud shows.
