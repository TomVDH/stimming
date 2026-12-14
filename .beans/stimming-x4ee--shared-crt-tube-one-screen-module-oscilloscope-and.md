---
# stimming-x4ee
title: 'Shared CRT tube: one screen module, Oscilloscope and Sonar first'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-14T04:16:13Z
updated_at: 2026-12-14T09:19:14Z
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
- Owner: the Sonar chat builds the module (Scope chat, 2026-12-13). The Scope chat switches the Oscilloscope over once the API lands; its CRT refresh, dust, glare and glitch steps go into this module.
- Port source, scope/src/main.ts: DECAY and GHOST (1775-1788), SCREEN (1865-1944), GLASS (1946-1980), WARP 0.045 and FRINGE 0.011 (1766-1769), GHOST_K 0.35 and TRAIL 0.6 (2413), PHOS (1747-1760). DOWN and BLUR (1832-1864) copy glow.js bloomChain: use bloomChain, not a new copy.
- Toy-only: the picture (the scope's beam, Sonar's sweep), the HUD (the module takes a HUD texture), the phosphor table (per-toy presets; Teal is the scope default).
- Export a CPU `crtWarp()` and `crtUnwarp()` that match the shader, for pointer mapping.
- Per phosphor: the slow share and the ghost share are inputs (Tom wants less ghosting on P7, P19, P39).
- Later callers, assess only: TV tree, Degauss (`degauss/src/tube.ts`), NVG (`nvg/tube.js`), Press (`press/src/crt.ts`), the parked menu tube (`shared/menu/tube.js`).

## Checklist
- [ ] Diff the Oscilloscope and Sonar tube shaders; list where they differ
- [x] Agree the owner with the Oscilloscope chat
- [x] Tom's yes on this spec (2026-12-13: "OK")
- [x] Build the module (`shared/crtscreen.ts`, so the menu's `menu/crt.ts` stays apart) and the Dev group
- [x] The CRT card in the FX lab
- [ ] Oscilloscope calls it, at parity
- [x] Sonar calls it: the same shader maths with Sonar's values in FX_PRESETS; checked by eye in the pane
- [x] Docs: shared/AGENTS.md Files row, shared-fx.md map
