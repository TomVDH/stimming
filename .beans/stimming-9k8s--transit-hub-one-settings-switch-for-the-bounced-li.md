---
# stimming-9k8s
title: 'Transit hub: one Settings switch for the bounced light and the traced shadows'
status: completed
type: task
priority: normal
tags:
    - toy:transit
created_at: 2026-12-25T00:56:47Z
updated_at: 2026-12-25T01:09:20Z
parent: stimming-vr8w
---

Tom, 2026-12-24: "lots of visual gltiches -- give me catch all control for GI and raytracing in uesr settings".

- [x] A switch in Settings, on by default, kept for the next visit
- [x] Off: the plain lights, and the shadow map for the big boxes too
- [x] Close views looked at, on and off
- [x] Tests, docs
- [x] Tom's look (Tom, 2026-12-24, on the glitches: "Yes, gone")

## Summary of Changes

Settings has a switch, GI and ray tracing, on by default. Off, the plain lights and the shadow map light the block, and the big boxes cast in the shadow map. The glitches came from the depth pass, which is out (stimming-2dnp).
