---
# stimming-3p2g
title: 'Environment: layer passes draw only over their measured screen box'
status: todo
type: task
priority: normal
tags:
    - toy:tornado
created_at: 2026-11-29T06:42:13Z
updated_at: 2026-12-14T20:13:15Z
parent: stimming-dwwg
---


From stimming-wudc's scene split (2026-11-28): Tornado alley's 18 object passes cost about 17 ms of a 45 ms frame on the M3 Pro. Each pass draws full screen once per layer it fills and computes all four layers each time (`passFS`, the runner's layer loop in `shared/environment.js`).

Tom, 2026-11-28: "Yes, change it"; then, told that several outputs per draw freeze D3D11 (stimming-azxj), he picked "Clip each pass to its box".

Change: a pass may opt into a box. The runner draws it once at a quarter size, reads the covered area back without a stall, and scissors the pass to that box plus a margin. A new camera key clears every box. Measured by hand first: most object passes cover 0 to 5 % of the screen; clipped, the frame went from about 52 to 40 ms at 1.8 MP. Only Tornado alley uses layer passes.

- [ ] Tom's yes (shared/ change)
- [x] The runner: box passes, the quarter-size probe, async read, scissor
- [x] Tornado alley: box the still objects (farm, plain); a camera key
- [ ] Pixel compare against the old path; frame time before and after
- [x] Tom judges it live

## Result (2026-11-28, M3 Pro, 1.8 MP, three F4.5)

- Picture: once the boxes settle, a boxed frame and a full frame match to the pixel (0 of 3.0 M pixels differ by more than 2/255). The first frame after a new box differs in 4 pixels.
- Frame, four pairs: boxed 51.5 to 59.1 ms (median about 54), full 56.8 to 62.3 ms (median about 57.5). About 4 ms.
- Boxing every object pass by hand gave about 12 ms. The rest sits in passes that move or fall (cars, debris, trees, the line, the towers), so they draw whole.

Tom, 2026-11-28: judged live, "Yes, commit it".

## Fault found (2026-11-29): the box read stalls the live loop

The probe's `getBufferSubData` blocks the page for 20 to 470 ms each time (traced live: every slow frame was this call). The fence was signalled, but the call still waits for the GPU process to drain the frame's queued draws. In the live loop at 1.8 MP with Tom's settings: 59 frames in 8 s and stalls of 1.1 to 1.7 s with the probe; 222 frames in 15 s and no gap over 250 ms without it.

Why the check missed it: the timing compared boxed and full frames with a pixel read after each frame, so every frame was already synchronous. It never ran the free loop. A change to the loop must be timed in the free loop (requestAnimationFrame intervals), not only frame by frame.

Tornado alley no longer asks for boxes (`BOX = OBJ` in tornado/main.js). The runner's box code stays, unused. To bring it back: find the box without a read-back. One way: draw the quarter-size probe, then a tiny shared program that discards empty pixels, once per row strip and column strip inside ANY_SAMPLES_PASSED queries; query results arrive with no stall.

- [ ] Replace the read-back with occlusion queries, or remove the box code
- [ ] Time it in the free loop
