---
# stimming-ouvo
title: 'Pottery wheel: MVP in Slate'
status: completed
type: feature
priority: normal
tags:
    - toy:pottery
created_at: 2026-12-07T01:07:47Z
updated_at: 2026-12-14T20:11:25Z
parent: stimming-p0bu
---


Idea 291. Stack type: Scene (three.js 0.170, TypeScript in pottery/src/). Plan: docs/plans/pottery.md.

## Steps (docs/plans/pottery.md)

- [x] Tom approves the plan
- [x] 1. Scaffold and the pull
- [x] 2. Off-centre
- [x] 3. The fold
- [x] 4. The best mark
- [x] 5. Wet clay
- [x] 6. The wheel and the studio
- [x] 7. Hardening
- [x] 8. Toy doc and tile

## Notes

- Step 1: Tom said good (2026-12-06).

- Step 2: Tom said good (2026-12-06).

- Step 3: Tom said good (2026-12-06).

- Step 4: Tom said good (2026-12-06).

- Step 5: Tom said good (2026-12-06).

- Step 6: Tom said good (2026-12-06).

- Step 7 built and pushed: keyboard pull (up arrow, left and right drift), QA of sleep, hidden tab, reduced motion, perf and console. Waits on Tom's judgement.

- Step 7: Tom said good (2026-12-06).

- Step 8 built and pushed: toy doc complete; the Slate tile and its icon on stimming-a6b7. Waits on Tom's verdict on the icon.

- Step 8: Tom said the icon is good (2026-12-06).

## Summary of Changes

Pottery wheel is built in Slate, steps 1 to 8 of docs/plans/pottery.md, each judged by Tom.
Three.js scene in pottery/src/: pull the clay tall with the pointer or the up arrow; drift and fast pulls bend it off-centre; past the limit it folds and slumps.
A ruler with a pencil best mark, wet clay with throwing rings, a bright studio with an aluminium wheel head and splash pan.
Sleep, hidden tab, reduced motion and perf are checked. Tests: tests/pottery-clay.test.mjs. Doc: docs/toys/pottery.md.
The Slate tile and icon are on stimming-a6b7; its favicon waits on Tom (tools/favicons.mjs). Sign-off stays with Tom.
