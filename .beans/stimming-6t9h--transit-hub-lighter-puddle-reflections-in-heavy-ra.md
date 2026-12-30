---
# stimming-6t9h
title: 'Transit hub: lighter puddle reflections in heavy rain'
status: in-progress
type: task
priority: normal
tags:
    - toy:transit
created_at: 2026-12-25T10:42:36Z
updated_at: 2026-12-25T10:48:44Z
parent: stimming-vr8w
---

Tom, 2026-12-25: "Make rain lighter". Heavy rain with ray tracing draws 2.2 million triangles in 280 calls, since the puddle mirror draws the whole scene again. The limits are 1.5 million and 250.

- [x] Count what the mirror draws
- [x] The mirror leaves out what no puddle can show
- [x] The puddles look the same
- [x] Tests, docs
- [ ] Tom's look

Measured in heavy rain with ray tracing. Taking the subway out made the frame about a quarter faster (stimming-2jce). The mirror cost about 4 ms of a frame, so a running scene now draws it in every second frame. Each picture keeps its own place: a frame that reuses one differs by more than 12 of 255 in 0.03 % of its pixels.
