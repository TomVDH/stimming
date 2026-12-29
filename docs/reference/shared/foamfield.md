# `foamfield.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- A part: the foam field.
- Nested squares of foam dye (96, 384 and 1536 m, 512 cells each) that follow the camera.
- A breaking crest lays foam; it stays on the water, drifts and fades, so a trail is what the crest left.
- The surface reads it (the `field` option of `createSeaSurface`); beyond the squares the analytic foam stays.
- Optional on the Water card (Foam model).
