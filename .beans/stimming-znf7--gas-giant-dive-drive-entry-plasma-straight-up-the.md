---
# stimming-znf7
title: 'Gas giant dive: drive entry plasma straight up the port'
status: completed
type: task
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-21T09:01:12Z
updated_at: 2026-12-21T09:07:02Z
parent: stimming-xznd
---

Tom: look up real reentry imagery. Sheets stab and oscillate vertically. No wobble.
- [x] Inspect actual capsule footage.
- [x] Lock the lateral position and vary reach along the flow.
- [x] Verify the new motion and the renderer outputs.

Reference: NASA Orion, Artemis I, art001m1203451716 at 05:33. The bright tracks hold their bearing. Their length and intensity change within tenths of a second.

## Summary of Changes

The sheets and sparks stay on fixed vertical tracks in the capsule. The tips surge and retreat independently. Heat bends the view only along the flow. Compared with nine frames from NASA Orion at 05:33.

Checked WebGPU and WebGL2 at peak heat and compared the changing reach across frames. Checked 1280 x 800, 375 x 812 and 812 x 375. GPU generation, build, toy TypeScript and six depth tests passed.

NEXT: Tom to review the vertical throw from ?dev&alt=205.
