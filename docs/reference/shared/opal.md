# `opal.js`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Play of colour in opal (GLSL for raw WebGL2, plus JS), after Opal turn (stimming-u9ue): the host defines `float opalRim(vec2 xy)` (1 at the stone's centre, 0 at its outline), pastes `OPAL_GLSL`, and calls `opalInside(P, N, rd, lightDir, upDir, pixelWidth, keyGain)` for the stone's inner colour.
- `OPAL_STONES` holds five presets (black opal, boulder, fire opal, crystal, Ethiopian); `opalLook(stone, toy)` gives a stone's numbers, with the toy's row from `fx-presets.js` on top.
- `opalDomains(look, inside)` builds the cell table (and the cells the sound reads); `opalGL(gl)` uploads it and `bind(prog, look)` sets the uniforms.
- Dev rows: `DEV_ROWS.opal`.
- Shader bench card: Opal.
- Opal turn is the first caller.
- Front: `opal-fx.ts`; `OPAL_DEFAULT` reads it.
