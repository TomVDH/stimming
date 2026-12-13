---
# stimming-ouac
title: 'Toys: the shared ACES curve (ouAces) in place of their own copy'
status: in-progress
type: task
created_at: 2026-12-13T09:20:00Z
updated_at: 2026-12-13T09:20:00Z
parent: stimming-3s8z
---

Tom, 2026-12-13: "do 3", on the FX catalogue's merger list. 29 toys carry the film curve word for word as `film()` or `aces()`, the same as `ouAces()` in `shared/output.js`. Each toy pastes `OUTPUT` in place of its copy and calls `ouAces()`. The maths is the same expression in the same order, so no pixel changes. One commit per toy.

Not in this bean: copies that scale or reshape the curve (Waterwheel and Spectrogram pre-scale x; Chromatography, Moire, Deep vent, Steel line inline it; Star Chart and Albedo change it).

## Checklist

- [x] List the exact copies (29 toys)
- [x] Each toy: import OUTPUT, paste it in place of the copy, rename the calls
- [x] Build, type check and tests pass
- [x] Each changed shader compiles as before (glslangValidator, old and new side by side)
- [ ] Tom's look: no toy changes
