---
# stimming-zika
title: 'Shader bench: the WebGL2 finish matches WebGPU on three cards'
status: completed
type: task
priority: normal
created_at: 2026-12-27T21:58:14Z
updated_at: 2026-12-27T22:03:02Z
parent: stimming-sluc
---

Tom, 2026-12-27: 'Match the finish'. On World precipitation (Albedo), Pane drops (Simulated on Albedo) and Volume noise, the WebGL2 side loses the bench's own glow, vignette and grain, so it shows what WebGPU shows.

- [x] World precipitation on Albedo
- [x] Pane drops, Simulated on Albedo
- [x] Volume noise

## Summary of Changes

- `shaderbench/albedobench.js`: `benched(id, plain)`. A card with a WebGPU side draws its WebGL2 side with no glow, vignette or grain, on the ACES curve that the WebGPU scene uses. World precipitation and the Simulated pane use it. The Analytic pane keeps the bench finish: it has no WebGPU side.
- `shaderbench/noisebench.js`: the WebGL2 slice has no glow, vignette, grain or tone curve.
- Seen in the pane: World precipitation and Volume noise look the same on both backends. On the Simulated pane the finish matches; the scene behind the WebGL2 pane is more blurred, which is the pane itself and not the finish.
- Fonts: no type change.
