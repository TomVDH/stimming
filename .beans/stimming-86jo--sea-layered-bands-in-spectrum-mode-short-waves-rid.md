---
# stimming-86jo
title: 'Sea: layered bands in Spectrum mode (short waves ride the long ones)'
status: in-progress
type: task
created_at: 2026-12-14T09:22:12Z
updated_at: 2026-12-14T09:22:12Z
parent: stimming-380j
---

Step 3 of the Storm Passage gap list (Tom, 2026-12-14: 'ok').

- [x] Surface: layerPts(); disp() and slopes() read the layered points
- [x] Waterscape: the spray's cells layer the same way; SEA_VERSION 30
- [x] Checks: tsc, tests, pane
- [ ] Tom judges

## Water card v35b, 2026-12-28

Tom: “Spike it as 35b”. Shader bench (stimming-sluc), separate from East Van.
Reference: https://github.com/Zicore/swash. Keep the v34 rollers and spray.

- [x] Optional short wind waves and gusts on the shared sea
- [x] Compare v34 and v35b on the Water card, both compute paths
- [ ] Tom judges before any adoption

`shaderbench/?m=ocean&sea=35b` at Weather 0.85. Paused v34 matched the
original and the return from v35b (`d6dcee3a`, 1056 × 1508). v35b repeated
at `3ee2c514` on WebGPU. The two 128² ripple transforms agreed within half
an 8-bit step per channel at 1.3 s.

M3 Pro, pane, isolated transform with a synchronising pixel read, median of
36 frames: read alone 0.3 ms, WebGL2 1.4 ms, WebGPU with upload 2.3 ms.
Full playback varied from about 5 to 9 fps across runs on both versions.
The spray still reads its cells back every frame. No toy adoption.
