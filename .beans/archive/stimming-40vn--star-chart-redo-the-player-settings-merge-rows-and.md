---
# stimming-40vn
title: 'Star Chart: redo the player Settings, merge rows and plain labels'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-07T04:42:47Z
updated_at: 2026-12-14T20:08:27Z
parent: stimming-e35i
---


Tom, 2026-12-06: "we really need to redo the user settings -- merge a couple of settings -- for instance if a volume is set to 0 then it turns the sound off - thats several lines saved -- also quality etc labels and what not -- this may be an opportunity for a slight redesign of the user settings menu".

Star Chart only. The shell's Settings in shared/ does not change.

- [x] List every Settings row now
- [x] Propose merges, labels and layout; Tom says yes (2026-12-06: "Yes, build it")
- [x] Sound: one slider per layer, 0 is off
- [x] Motion and Cinematic in one row
- [x] Detail: one row for volume, hole and pixel detail
- [x] Old stored keys map to the new rows
- [x] Doc lines in docs/toys/starchart.md
- [x] Tom approves live; commit and push (Tom, 2026-12-06: "Approved")

Built 2026-12-06 in four commits: sound sliders, Motion, Detail, layout. Rows: Picture (Activity, Motion, Detail), Sound (Choir, Rumble), Site (Calm). Waiting for Tom's live look.

## Summary of Changes

- Choir and Rumble: one slider each, all the way left is off.
- Motion: Lively, Film (the old Cinematic mode) or Slow (the old Calm).
- Detail: Low, Standard or High sets the volumes, the holes and the pixel ratio; the site Quality row leaves Star Chart.
- Layout: Picture (Activity, Motion, Detail), Sound (Choir, Rumble), then the site's Calm. 11 rows became 6.
- Old stored keys move once into the new rows; a muted user stays muted.
