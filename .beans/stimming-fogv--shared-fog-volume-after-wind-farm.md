---
# stimming-fogv
title: 'Shared: fog volume, after Wind farm'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-13T06:55:00Z
updated_at: 2026-12-18T07:42:02Z
parent: stimming-vqjw
---


Tom, 2026-12-12: "Okay let's do it," on the four lifts in the FX catalogue doc (https://claude.ai/artifact/XrSwQZpbq2p7Z7yfozb2TZ). Wind farm's fog march is the reference.

## Checklist

- [x] shared/fogvolume.js: fvMarch and fvLight word for word from Wind farm's fogMarch and fogLight; fvSea from its base, bank and mist terms
- [x] The toy's own layers (turbine-height sheets, rain curtains, spray) stay in Wind farm; a host adds them in its fvSigma()
- [x] Compiles as GLSL ES 3.00 (glslangValidator)
- [x] FX lab card Fog volume (fxlab/fogbench.js); FOG_VOLUME now declares fvSigma(), so the host defines it after the paste
- [ ] Tom's look on the card
- [ ] Wind farm adopts in its own chat
