---
# stimming-0k76
title: 'Shared: signed vertical airflow for the simulated wet pane'
status: completed
type: task
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-21T07:37:21Z
updated_at: 2026-12-21T07:40:51Z
parent: stimming-xznd
---

Tom approved an optional vertical airflow input for Gas Giant.
- [x] Add signed vertical wind without changing existing callers.
- [x] Check direction, rest and reversal.

## Summary of Changes

WetDrive accepts the windDir angle already supplied by the Glass rain card. Drops slow and turn in place. Their tails, tracks and windward margin follow. Existing side-only callers matched the previous drop states in a seeded comparison. The browser speed map showed down, up, down, down for rest, updraft, downdraft and rest. Shared TypeScript passed.
