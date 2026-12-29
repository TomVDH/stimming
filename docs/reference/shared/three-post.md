# `three-post.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- three.js post (0.170 and r187), Railgun's look as Observatory trimmed it.
- `bokehPass(THREE, { Pass, FullScreenQuad }, camera, { max, samples })`: depth of field with clean round or bladed discs and no noise; Sonder is the reference.
- `bloomPass(THREE, UnrealBloomPass, { strength, radius, threshold, renderer })`: soft knee, round Gaussian layers, B-spline upsample, lens dirt, warm halation.
- Per-toy overrides: `dirt` (1.6, 0 is off), `halation` (true), `knee` (5).
- `lensDirt(THREE)`.
- `filmGrade(THREE, ShaderPass, look)`: split tone, contrast, matte floor, vignette, grain.
- `dofPass(THREE, { Pass, FullScreenQuad }, camera)`: a spiral gather from the depth texture.
- Import `flashguard-three.js` before `bloomPass`.
- Strict TypeScript; the build writes `three-post.js`.
- Observatory is the reference.
- Its `shaderbench/` card is Bloom, grade and depth of field.
- Front: `THREEPOST_FX` (`threepost-fx.ts`), Observatory's chain.
