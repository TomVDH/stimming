# `jet.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Jet exhaust (Tom, 2026-12-08: "can the jet hover be brought in the shared fx"): Jet hover's gas, a copy of `fire.js` with its additions marked "Jet hover:": jets with driven cores, shock diamonds, a solid floor, steam, sky and sun light on the smoke, an air stream, soot, a heat sum for the shimmer, a march inside the box.
- `createJet({ THREE, TSL, curl, renderer, grid, size, center, ... })`, the same calls as `createFire`.
- Kept apart from `fire.js`, so Fire's look stays its own.
- `@ts-nocheck` for TSL, as `film-tsl.ts`; the build writes `jet.js`.
- Jet hover is the reference.
- Night catapult uses it for its exhaust and its deck steam.
- Its `shaderbench/` card is Jet exhaust.
- Front: `jet-fx.ts`.
