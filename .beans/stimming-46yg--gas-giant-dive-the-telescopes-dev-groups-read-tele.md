---
# stimming-46yg
title: 'Gas giant dive: the telescope''s Dev groups read Telescope again'
status: completed
type: bug
tags:
    - toy:gasgiant
created_at: 2026-12-25T01:15:56Z
updated_at: 2026-12-25T01:15:56Z
---

The shared probe effects renamed their groups from Probe to Spacecraft. scope.ts still replaced 'Probe', so the telescope's Dev groups read 'Spacecraft camera'.

- [x] Replace 'Spacecraft' with 'Telescope' in gasgiant/src/scope.ts

## Summary of Changes

One line in gasgiant/src/scope.ts: the group name swap follows the shared rename.
