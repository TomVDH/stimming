# `graphics.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- The Advanced graphics switches, pure: `makeGraphics({ toy, base, apply })` gives the rows for global illumination, ambient occlusion, ray tracing and screen reflections, for the bar's `graphics`.
- `preset(flags)` sets them from a level of detail.
- Transit hub uses it.
