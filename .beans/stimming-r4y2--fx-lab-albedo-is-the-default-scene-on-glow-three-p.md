---
# stimming-r4y2
title: 'FX lab: Albedo is the default scene on Glow, Three post, Daytime, Smoke, Glass rain and Precip'
status: in-progress
type: task
created_at: 2026-12-22T06:57:14Z
updated_at: 2026-12-22T06:57:14Z
parent: stimming-nbht
---

Tom, 2026-12-22: "Go to all". Step 2 of the plan in stimming-kkk5.

The effect code stays as it is: bench.js and postbench.js run on the Albedo card's own WebGL2 context and read its frame.

- [x] Bench cards read Albedo's frame: Glow, Smoke, Glass rain, Precip, and Flash guard's Scene pick
- [x] Three post runs its 0.170 chain on Albedo's frame
- [x] Daytime's hour drives Albedo
- [x] The dockyard is the fallback and stays in the Scene pick
- [x] Checks in the pane: scenes, Compare, Play, phone width
- [x] Docs and the registry list
- [ ] Tom's look


Checked in the pane: all seven cards on Albedo, the dockyard on Glow, Smoke and Three post, Compare, Play, wipes, 375 px on Daytime. No console errors.
Old fault fixed: with Compare on, a late dockyard model left the left side black.
