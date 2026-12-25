---
# stimming-b15g
title: Explosion on WebGPU
status: in-progress
type: task
created_at: 2026-12-25T01:16:28Z
updated_at: 2026-12-25T01:16:28Z
---

Tom, 2026-12-24: 'this is for webgpu dawg -- this is a webgpu shader first', then he picked 'Explosion on WebGPU'. It runs on fluid3d-tsl.ts and billows-tsl.ts (stimming-ewsk).

- [x] The timelines in a file of their own, for both backends
- [ ] shared/explosion-tsl.ts: every kind
- [ ] Card: Backend switch, opens on WebGPU
- [ ] Desert and ocean keep the look that Tom approved

Tom, 2026-12-24, mid-way: 'So how is this modular for lets say a ful lfeatured nuke effect -- what does billows do -- what does explosion do -- it is not makig sense -- wht does flui 3d do'. Proposed to him: Explosion becomes the director alone, and each thing you see is a part of its own (gas, smoke, fire, shock wave, mist rings, ground dust, debris). Today fire, shock, mist and dust sit inside explosion.ts, and the debris sits in the card.
