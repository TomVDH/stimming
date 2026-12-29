# `grade-fx.ts`, `gradecolour.ts`, `gradecheck.ts`, `gradelut.ts`, `grade-gl.ts`, `grade-tsl.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Colour grade (stimming-rh6k; Tom, 2026-12-20: "Build it"): exposure, white balance, primaries (lift, gamma, gain, offset), contrast, curves (luma, red, green, blue, hue against saturation), split tone, saturation, vibrance and tone mapping, the last step before the screen.
- `GRADE_FX` is the front, `DEV_ROWS.colour` its rows.
- `makeGrade()` in `grade-gl.ts` draws a linear half-float texture of the target’s own size to the screen on raw WebGL2; `makeGrade()` in `grade-tsl.ts` gives a node.
- `gradelut.ts` bakes the grade into a table of 49 steps a side that both backends read; exposure stays outside it, so it never bakes again.
- With no curve and every amount at rest there is no table.
- `gradecolour.ts` holds the steps before the curve: Bradford adaptation, ACEScct for the wheels, contrast and curves, Oklab for split tone and chroma.
- A curve has five points at fixed levels, each a shift in stops, and a monotone cubic through them; its amount is 0 until a toy or a drag sets it.
- No step there leaves sRGB: a colour eases toward the edge at its own hue and luminance.
- `check` shows false colour or clipping in place of the picture; `gradecheck.ts` holds the bands and both shaders build from them.
- `pixels(light)` grades half-float pixels on the CPU, for a scope.
- `gradeFromOutput()` turns a call of `output.js` into these keys, AgX excepted: `ouAgx()` tints grey.
- Transit hub loads it.
- The `shaderbench/` card is Grade.
