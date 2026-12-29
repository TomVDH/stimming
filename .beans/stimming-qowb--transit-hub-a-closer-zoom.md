---
# stimming-qowb
title: 'Transit hub: a closer zoom'
status: completed
type: task
tags:
    - toy:transit
created_at: 2026-12-24T10:49:21Z
updated_at: 2026-12-24T10:49:21Z
parent: stimming-vr8w
---

Tom, 2026-12-24: "allow for closer zoom".

- [x] Wheel, pinch and plus zoom in to a fifth of the distance, at the pointer
- [x] Test, docs, checked in the pane

## Summary of Changes

`focus.ts` finds the floor under the pointer and keeps it in its place while the camera goes in. On the way out the view returns to the block. The Dev sheet has the limit.
