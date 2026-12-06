---
# stimming-alwb
title: 'Shared: volume noise as a TypeScript module (shared/volnoise.ts)'
status: completed
type: task
priority: normal
created_at: 2026-12-06T21:40:32Z
updated_at: 2026-12-06T21:45:37Z
---

Tom, 2026-12-06: Flare stack is the test bed for the shared fx and weather modules; take the best parts that exist. Plan step 0 (plan file: Flare stack oil fire and storm sky). Track A item 2 of docs/plans/ts-shared-fx.md; advances stimming-y6mo.

The baked 3D Perlin-Worley volume (64 cubed, R billows, G fine Worley, B Worley) moves from flarestack/src/scene/volnoise.ts to shared/volnoise.ts. The GLSL stays word for word (the same as railgun/storms.js 28-56). Three.js classes come in as an argument. Flare stack is the reference toy; the frame stays the same.

- [x] shared/volnoise.ts: VOL_NOISE, volTex(three, renderer, size)
- [x] Build wiring: tools/build.mjs (hunk), shared/tsconfig.json, root tsconfig.json exclude, .gitignore
- [x] Flare stack imports it; local volnoise.ts goes
- [x] FX lab card: the three channels as slices
- [x] Docs: shared/AGENTS.md, docs/toys/flarestack.md, docs/plans/ts-shared-fx.md (copies to mothball)
- [x] Same frame, npm run check, npm run build

## Summary of Changes

- `shared/volnoise.ts`: `VOL_NOISE` and `volTex(THREE, renderer, size = 64)`, one bake per renderer and size. The GLSL and the bake settings are byte for byte the old Flare stack copy, so the frame does not change.
- Build: `menuEntries.push("shared/volnoise.ts")` in `tools/build.mjs`; `shared/tsconfig.json` include; root `tsconfig.json` exclude for the generated `.js`; `.gitignore`.
- Flare stack: `scene/sky.ts` and `scene/blast.ts` call `volTex(THREE, renderer)`; `scene/volnoise.ts` is gone.
- FX lab: a Volume noise card in Matter (`?m=noise`): a live slice per channel, Slice and Tiles knobs. Its Toys tab stays empty until `tools/stackaudit.mjs --write` runs.
- Copies to mothball, each in its own toy chat: `railgun/storms.js` `VOL_NOISE` with `railgun/src/fx/volnoise.ts`, `calaeno/trail.js` `bakeVol`.
- Doc gap: `docs/standards/typescript.md` (Shared FX modules) does not name the root `tsconfig.json` exclude.
