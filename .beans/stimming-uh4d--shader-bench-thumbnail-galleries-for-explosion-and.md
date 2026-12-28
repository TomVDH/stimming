---
# stimming-uh4d
title: 'Shader bench: thumbnail galleries for Explosion and Billows'
status: completed
type: task
priority: normal
created_at: 2026-12-28T09:06:41Z
updated_at: 2026-12-28T09:55:54Z
parent: stimming-sluc
---

Tom asks for the Lens selector on both cards and distinct new effects. Target 15 additional Explosion presets and 10 Billows presets.

- [x] Wire the Lens gallery pattern to both cards.
- [x] Author and render the presets.
- [x] Verify selection, playback, defaults and tests.

Tom, 2026-12-28: bake the Explosion shots and try baked playback as the default.

- [x] Render and check local clips for every Explosion kind.
- [x] Default to baked where available. Keep Live and compare frame times.

Tom, 2026-12-28: put the GPT shots in their own Astra tab.

- [x] Include the four existing WebGPU studies alongside the 15 new shots under Astra.

## Summary of Changes

Explosion has Original (20) and Astra (15 manual sources and four WebGPU studies). Billows has 11 looks. Baked is the local default for all 39 shots; Live and the standalone studies remain accessible. Verified all 17,040 frames by count, all 39 paused selections and 153 tests. Launch pad at 960 × 960: the live fireball fell to 5–6 fps. Baked played at 30 fps with no drops over six seconds. Clips stay local (274 MB). Type check blocked by unrelated shared/system-*.js errors.
