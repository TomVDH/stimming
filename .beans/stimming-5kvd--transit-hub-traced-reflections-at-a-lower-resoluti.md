---
# stimming-5kvd
title: 'Transit hub: traced reflections at a lower resolution'
status: completed
type: task
priority: normal
tags:
    - toy:transit
created_at: 2026-12-25T05:56:33Z
updated_at: 2026-12-25T07:17:00Z
parent: stimming-vr8w
---

Tom, 2026-12-24: "we wanna reduce the resolution of ray trace reflections".

- [x] The rays of the cars and the glass go to a small picture of their own
- [x] A Dev row for its size
- [x] Cost against today, tests, docs
- [x] Tom's look (2026-12-25: "Good")

## Notes

Rays on against rays off, forced frames at 859 x 830: 0 to 0.4 ms at the first view, 0 to 2 ms close to vehicles. Before: 0.5 ms and up to 3 ms. Other work on the Mac moves these numbers.

## Summary of Changes

The rays of the cars and the glass go to a small picture of their own, 0.4 of the frame's width and height. Dev row: Reflection resolution.
