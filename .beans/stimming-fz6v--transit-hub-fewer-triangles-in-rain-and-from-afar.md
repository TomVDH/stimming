---
# stimming-fz6v
title: 'Transit hub: fewer triangles in rain and from afar'
status: completed
type: task
priority: normal
tags:
    - toy:transit
created_at: 2026-12-25T10:09:58Z
updated_at: 2026-12-25T10:13:35Z
parent: stimming-vr8w
---

The Shared vehicles chat counted 2.4 million triangles in a frame. Counted by pass on 2026-12-25, first view: dry 1.36 million; heavy rain with ray tracing 2.47 million, since the puddle mirror draws the whole scene again. The parked bicycles are 209,000 of each.

- [x] The mirror skips the parked bicycles under the street
- [x] From afar the parked bicycles are a simple model
- [x] Same picture, checked
- [x] Tests, docs

## Summary of Changes

The puddle mirror leaves out the parked bicycles (layer DEEP). Over 80 m from the eye they are farBike, 210 triangles for 556. First view: dry 1.36 to 1.22 million, heavy rain with ray tracing 2.47 to 1.98 million. The trains and people under the street are still in the mirror.
