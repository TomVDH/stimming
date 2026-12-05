---
# stimming-3gjv
title: 'Toys: Show reset after manipulation with trailing undo icon'
status: todo
type: feature
priority: normal
created_at: 2026-12-02T09:00:59Z
updated_at: 2026-12-05T20:15:00Z
parent: stimming-a5rs
---

## Goal
Set the reset-button pattern for interactive toys. The reset control appears only after the user changes the scene from its initial state. Place it last among the toy's actions. Put a turnaround-arrow icon to the right of the reset label.

## Acceptance criteria
- [ ] Inventory existing toy reset controls and identify their initial-state and user-change signals.
- [ ] Define the icon, label placement, and alignment with each toy's action row.
- [ ] Show reset only after a user action changes the scene; hide it at the initial state.
- [ ] Reset restores the toy's initial scene and hides the control again.
- [ ] Apply the pattern one toy at a time, with no shared-shell change.
- [ ] Record any toy that cannot expose a reliable changed-state signal for follow-up.

## Scope
Toy reset controls only. Do not change reset buttons in Access Lab or other workbenches.
