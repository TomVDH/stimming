---
# stimming-f32n
title: 'Bismuth: a held press queues one extra frame callback per frame'
status: in-progress
type: bug
priority: low
tags:
    - toy:bismuth
created_at: 2026-11-15T19:03:58Z
updated_at: 2026-12-23T07:00:00Z
parent: stimming-3s8z
---

Found by the gl.js port harness (stimming-x1q5), 2026-11-15. Not fixed there: the port changes no behaviour.

While the ratchet runs, frame() sets raf = 0, then ratchetStep() calls poke(). poke() sees raf === 0 and calls wake(), which queues a frame. The finally block then queues a second one. Each held frame adds one more callback. The extras reschedule themselves until the 60 s sleep.

The extras skip the draw (now - lastDraw < 31), so the cost is JS calls, not GPU work. A clock where performance.now() equals the frame timestamp makes every extra callback draw, and the count doubles each frame: the harness crashed the tab that way.

Fix idea: in poke(), skip wake() while frame() runs, or let frame() own the reschedule.

## Todo

- [x] Fix in Bismuth's own chat, with a frame-count check

## 2026-12-23

A frame queues the next one only when none is queued. One callback per frame now, idle, held and after.
Before: the count grew to 19 per frame in cloud Chromium.
A held press ran the sim near 3 times real time, because `wake()` reset `lastDraw` each held frame. Tom asked for the fix (2026-12-23). A poke inside a frame no longer wakes, and a held press draws every frame as before. Measured in cloud Chromium with the draw stubbed: sim time per second 2.84 before, 1.00 now.

- [ ] Tom's look
