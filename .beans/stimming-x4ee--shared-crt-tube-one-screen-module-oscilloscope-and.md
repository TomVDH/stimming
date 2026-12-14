---
# stimming-x4ee
title: 'Shared CRT tube: one screen module, Oscilloscope and Sonar first'
status: draft
type: feature
created_at: 2026-12-14T04:16:13Z
updated_at: 2026-12-14T04:16:13Z
---

## Why
Tom, 2026-12-13: shared CRT module after the Sonar fixes, before Sonar's style work. Oscilloscope and Sonar each carry a CRT tube; Sonar's is a copy of the Oscilloscope's (sonar/index.html:365-483). The Oscilloscope bean stimming-hwu3 asks the same question (its open question 2).

## Spec
- Module: `shared/crt.ts` (strict TypeScript; the build writes `crt.js`). Raw WebGL2 GLSL strings and a small helper; no three.js.
- Parts: `CRT_TUBE` (barrel warp to the stage corners, colour fringe, mask, scanlines, roll band, halation, corner falloff and sheen, power-on), `CRT_GLASS` (dust and smudges, baked once per layout), `CRT_GHOST` (a short trail of what moves).
- Inputs: the toy's picture texture and its glow mips, the phosphor colours (flash, glow, dark), and a settings object. The toy keeps its own picture, decay and HUD.
- Reference: Oscilloscope. Parity rule: within 1/255 on a few pixels at most, Oscilloscope first, then Sonar.
- Dev rows: a `crt` group in `DEV_ROWS` (warp, fringe, mask, scanlines, roll, halation, dust, smudge, ghost); per-toy values in `FX_PRESETS.scope` and `FX_PRESETS.sonar`.
- FX lab card: CRT, one test picture with the rows.
- Later callers, assess only: TV tree, Degauss (`degauss/src/tube.ts`), NVG (`nvg/tube.js`), Press (`press/src/crt.ts`), the parked menu tube (`shared/menu/tube.js`).

## Checklist
- [ ] Diff the Oscilloscope and Sonar tube shaders; list where they differ
- [ ] Agree the owner with the Oscilloscope chat
- [ ] Tom's yes on this spec
- [ ] Build `shared/crt.ts`, the Dev group and the FX lab card
- [ ] Oscilloscope calls it, at parity
- [ ] Sonar calls it, at parity
- [ ] Docs: shared/AGENTS.md Files row, shared-fx.md map
