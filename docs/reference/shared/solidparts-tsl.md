# `solidparts-tsl.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Solid parts (stimming-w1n5): `solidParts(TSL, scene)` takes the colour out of the shadow pass and of Screen light's first pass for each opaque material, where nothing reads it.
- Call it once, when all parts stand and before the first compile.
- East Van went from 27 shadow shaders to 6.
- A material that cuts holes with `Discard()` sets `userData.cuts = true`.
