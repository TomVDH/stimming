---
# stimming-wvxe
title: 'Transit hub on WebGPU: the whole toy, WebGPU first'
status: in-progress
type: epic
created_at: 2026-12-28T21:56:43Z
updated_at: 2026-12-28T21:56:43Z
---

Tom, 2026-12-28, in the Transit hub chat: "The whole toy". The question was how much of Transit hub moves to WebGPU. Before it, in the East Van View chat, which passed it on: "Yes -- instruct Transit Hub to get these out on webgpu -- wtf -- why are we still only going for webgl first".

## Order

- [x] 1. Traced reflections and sun shadows on WebGPU, on the Vehicles card. No toy changes (`stimming-ps2z`)
- [x] 2. Transit hub to three.js 0.187.0, with the same picture (`stimming-er77`)
- [ ] 3. The other effects of the diorama kit, one at a time, each with its card on WebGPU: surfaces, bounced light, contact shade, lamp shadows, puddles, rain, water
- [ ] 4. Classic on WebGPURenderer, compared with the old one by Tom. Then the other places, one by one

The WebGL2 half stays for browsers without WebGPU. New effects start on WebGPU.

This closes the debt in `stimming-mgeh`.
