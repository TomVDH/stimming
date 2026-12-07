---
# stimming-cqe4
title: 'Ship launch and Fireworks: the split map for shared FX'
status: in-progress
type: spike
priority: normal
created_at: 2026-12-07T00:40:48Z
updated_at: 2026-12-07T00:45:22Z
parent: stimming-3s8z
---

Tom, 2026-12-06: the split map for Track B item 1 (docs/plans/ts-shared-fx.md), read only, for Gemini. The Kimis port Ship launch and Fireworks at the same time; this map plans the split step that follows.

- [x] Map each FX family in launch and fireworks: functions, shaders, state they read
- [x] Match each to a shared module that exists or is planned
- [x] Write docs/plans/launch-split.md: the src/ layout per toy and the lift order
- [ ] Review the Kimi port diffs when Claude asks


## Report

- Wrote `docs/plans/launch-split.md` (status: draft, waits for Tom; bean: stimming-cqe4) from `HEAD:launch/index.html` and `HEAD:fireworks/index.html`.
- Confirmed the 8 FX families in `docs/plans/ts-shared-fx.md` and added 4 findings: `K2_NOISE` (word for word), `K2: orbs` (both toys), `launch` 96-cubed volume noise bake (word for word `shared/volnoise.ts`), and single-toy boundaries (smoke train, 2D fluid, DoF, letterbox in `launch`; smoke puffs, flares, clouds, snow in `fireworks`).
- Classified every shared family: word for word (`K2_NOISE`, `makeBloom`, `renderMirror` setup), near copy (`K2_HAZE`, `makeOrbs`, `K6` sparks, `makeGrade`), and different (`K2_SKY` beyond `k2stars`, water surface shaders, smoke).
- Mapped target `src/` folder layouts by part for both toys (matching `observatory/src` and `railgun/src`) with free FX modules taking inputs as arguments.
- Ordered the lift queue: immediate existing-module adoptions (`volnoise.ts`, `grade.js`, `flare.js`, `sky.js`), then lift 1 (`shared/three-post.ts` bicubic bloom options) with deterministic same-frame proofs for both toys.
