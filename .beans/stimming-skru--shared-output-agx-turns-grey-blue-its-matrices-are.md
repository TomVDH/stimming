---
# stimming-skru
title: 'Shared output: AgX turns grey blue, its matrices are transposed'
status: todo
type: bug
priority: high
created_at: 2026-12-20T12:07:19Z
updated_at: 2026-12-20T12:07:19Z
parent: stimming-vmj5
---

`ouAgx()` in `shared/output.js` holds three.js's AgX inset and outset matrices in row order, but GLSL reads them as columns. Both matrices are transposed, so greys turn blue.

| Light (grey) | `output.js` | three.js |
|---|---|---|
| 0.18 | 109, 115, 157 | 128, 128, 128 |
| 1 | 162, 187, 249 | 202, 202, 202 |
| 4 | 184, 224, 255 | 239, 239, 239 |

Found while the Grade card was built (`stimming-rh6k`). The card has the matrices in the right order.

Who shows it: Sonder and East Van Alley, only when Tone is set to AgX; both start on ACES. `wires/main.js` has its own copy with the same fault. Fake Cash plans to adopt `ouAgx()` (`stimming-4fy8`).

- [ ] Tom's yes: the picture of the AgX option changes in Sonder and East Van Alley
- [ ] Transpose both matrices in `shared/output.js`, and in `wires/main.js`
- [ ] A test that grey stays grey
- [ ] `gradeFromOutput()` in `shared/grade-fx.ts` maps `ouFilmAgx` and `ouAgx` to AgX again
