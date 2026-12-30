# `ocean-surface.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- A part: the sea surface Flare stack runs: the ring mesh, the sea shader (`createSeaSurface`), the rollers (`ROLLERS`, `SPILL`), and the pure roller maths the shader also follows (`legSway`, `crestCap`, `rollerHeightAt`), which lives in `ocean-rollers.ts` with no renderer, so the Shader bench's figures read it too.
- Option `fine` adds the fine-detail shading after Storm Passage (MIT): fine normals and a wind ripple, a trough shadow, teal scatter, foam lace and bubble light.
- Flare stack and the Water card both run it, through `waterscape.ts`.
- Option `host` (`SeaHost`) takes a toy's own GLSL: a mirror, a shore cut, fog, and display output with no tone mapping.
- The mesh's y sets the water level.
