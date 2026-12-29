# `star/`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- The TSL star kit (three.js 0.186.1; Tom, 2026-12-13: yes; bean `stimming-1q7t`).
- `light.ts`: a star's light by temperature (Planck through CIE 1931, the Sun as white).
- `noise.ts`: Star Chart's star noise in TSL.
- `tone.ts`: Star Chart's Sun tone.
- `planck.ts`: the Planck ramp texture data.
- `rim.ts`: the corona's reach and the chromosphere's colour.
- Planetarium's far-star face uses it; Star Chart's WebGPU renderer will.
- Strict TypeScript, `noise.ts` unchecked (TSL types are 0.170); the build writes each `.js`.
- `tests/planetarium-star.test.mjs` runs after a build.
