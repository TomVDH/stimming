---
# stimming-u1o6
title: 'Gas giant dive: hold Space to descend without scrolling'
status: completed
type: bug
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-20T21:40:43Z
updated_at: 2026-12-20T21:41:35Z
parent: stimming-iyp7
---

Tom: holding Space scrolls to the annex.
- [x] Check first key and repeats
- [x] Stop scrolling and verify release, focus and blur

## Summary of Changes

Signal consumes the first press but skips repeats. Gas giant now cancels the repeated browser scroll while diving, accepts Space after a Depth drag and releases on blur. In-app key events: 22 repeats cancelled, scrollY 0, approach advanced. Keyup and blur released the hold. Build and toy types pass.
