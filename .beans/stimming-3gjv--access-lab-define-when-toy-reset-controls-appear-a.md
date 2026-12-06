---
# stimming-3gjv
title: 'Toys: Show reset after manipulation with trailing undo icon'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-02T09:00:59Z
updated_at: 2026-12-06T06:25:22Z
parent: stimming-a5rs
---

## Goal
Set the reset-button pattern for interactive toys. The reset control appears only after the user changes the scene from its initial state. Place it last among the toy's actions. Put a turnaround-arrow icon to the right of the reset label.

## Acceptance criteria
- [x] Inventory existing toy reset controls and identify their initial-state and user-change signals.
- [ ] Define the icon, label placement, and alignment with each toy's action row.
- [ ] Show reset only after a user action changes the scene; hide it at the initial state.
- [ ] Reset restores the toy's initial scene and hides the control again.
- [ ] Apply the pattern one toy at a time, with no shared-shell change.
- [ ] Record any toy that cannot expose a reliable changed-state signal for follow-up.

## Scope
Toy reset controls only. Do not change reset buttons in Access Lab or other workbenches.

## Inventory (2026-12-05)

Nine toys have Reset (or Restart) on the bar. Chladni's verb is reset, but its label is Scatter, so it is not in scope.

| Toy | Shelf | Changed-state signal | Fit |
|---|---|---|---|
| railgun | main | A rock lives; `resetReady()` in `src/play/reset.ts` | Done. Needs only the icon |
| washer | main | The first spray after the start or a reset | Good |
| steelwool | main | The first touch of the battery | Good |
| geoboard | lab | The first band placed | Good |
| tablecloth | lab | The first yank | Good |
| eventhorizon | lab | The camera leaves its home view | Good |
| drone | lab | The drone leaves its start | Good |
| ascent | lab | None: the flight runs by itself | Follow-up: Reset may stay on |
| piwalk | lab | None: the walk runs by itself | Follow-up: Restart may stay on |

Icon: a turnaround arrow as inline SVG in each toy's label, after the word, stroke in `currentColor`. No shared change (check 7 allows a toy's own icon).

## Pilot: Pressure washer (2026-12-05)

Tom: "Yes, pilot on washer". Reset is hidden at the start and on a new surface. The first spray shows it. A press hides it again. The label is `Reset` with a turnaround arrow after it, inline SVG; the shell draws it 18 px in the toy's ink. Checked on localhost:8000. Waits on Tom's look before the next toy.
