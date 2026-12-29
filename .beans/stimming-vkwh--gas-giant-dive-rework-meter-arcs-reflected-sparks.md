---
# stimming-vkwh
title: 'Gas giant dive: rework meter arcs, reflected sparks and burnout'
status: completed
type: task
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-22T21:53:43Z
updated_at: 2026-12-22T22:05:05Z
parent: stimming-xznd
---

Tom: rework the blue jolts and the explosion flare as the meter smokes and dies. Make the sparks specular and reflect them on the inside of the window.

- [x] Inspect the existing failure and reflection geometry
- [x] Tie arcs, sparks, pane reflections and smoke to the terminal
- [x] Check warning, burst and decay on both renderers and reduced motion

## Summary of Changes

Two arcs across the meter contacts precede a compact white flash. Tumbling copper filings share trajectories with their inner-pane reflections. A short volume march carries a puff and thread of smoke above the scorched contact. Checked both renderers through the sequence, the reduced-motion shader path, phone layouts, and live warning-to-short timing.
