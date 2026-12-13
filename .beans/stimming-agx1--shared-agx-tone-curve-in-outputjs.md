---
# stimming-agx1
title: 'Shared: AgX tone curve in output.js'
status: in-progress
type: feature
created_at: 2026-12-13T06:25:00Z
updated_at: 2026-12-13T06:25:00Z
---

Tom, 2026-12-12: "Okay let's do it," on the four lifts in the FX catalogue doc (https://claude.ai/artifact/XrSwQZpbq2p7Z7yfozb2TZ, section "Toy versions that beat the shared module"). A toy adopts it in its own chat, never from here.

## Checklist

- [x] ouAgx, ouAgxCurve and ouFilmAgx in shared/output.js, Wires' copy word for word
- [x] Compiles as GLSL ES 3.00 (glslangValidator)
- [x] FX lab Output card: AgX in the curve list
- [ ] Tom compares AgX against ACES in FX lab
- [ ] Adoption (Wires, Fake Cash, Star Chart) in each toy's own chat
