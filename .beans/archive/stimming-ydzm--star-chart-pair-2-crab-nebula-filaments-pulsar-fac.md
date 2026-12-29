---
# stimming-ydzm
title: 'Star Chart: pair 2, Crab Nebula filaments; Pulsar face'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-07T05:03:23Z
updated_at: 2026-12-14T20:11:40Z
parent: stimming-e35i
---


Pair 2 of the two-by-two fix order in stimming-4vft (Tom, 2026-12-06: 'go').

Fix #3: Crab Nebula. Contrast reads inverted: grey cells with dark crack lines, like cracked stone. The real Crab: bright orange-red filaments over a blue-white synchrotron glow.
Fix #6: Pulsar (Vela). At the full view it reads as a dark, cratered blue moon; up close it is bright white. A smooth, bright face at every view; keep the two polar hot spots.

- [x] Crab: bright warm filament walls, blue glow in the cells
- [x] Pulsar: smooth, bright face at every view
- [x] Tom judges both live
- [x] Commit through tools/commit.sh

## Summary of Changes

Tom judged both live (2026-12-06): Crab, "Good, do the Pulsar"; Pulsar, "Good, commit pair 2".
- Crab (render.js crabNeb): the filaments glow by themselves (floor 0.55, emission 2.2), gold inside to orange-red outside; no mint; the backsides stay warm. The synchrotron glow is a dimmer blue (0.55). Extinction 3.4 to 1.4, so the walls no longer read as dark cracks.
- Pulsar (sun.js neutron): face texture 0.55 to 0.1, a smooth face with no crater mottle. The Crab's pulsar is unchanged.
