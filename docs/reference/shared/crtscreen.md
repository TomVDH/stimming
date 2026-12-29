# `crtscreen.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- CRT screen (raw WebGL2; Tom, 2026-12-13: yes; bean `stimming-x4ee`): a phosphor tube face behind dusty glass.
- The toy draws flash into red and glow into green of a float target; `CRT_DECAY` fades it, `CRT_GHOST` trails it, `CRT_GLASS` bakes dust and smudges once per layout, `CRT_SCREEN` shows it: bulge, fringe, grille, scanlines, HUD light and halo, cable echo, roll band, falloff, sheen, power-on.
- `setCrt(gl, uniforms, look, colours, frame)` sets the screen; the toy binds the accum, bloom, HUD and glass textures.
- `crtWarp()` and `crtUnwarp()` match the shader's bulge for the pointer.
- The look (`CRT`, the Oscilloscope's) is `DEV_ROWS.crt`; per-toy values sit in `FX_PRESETS[toy].crt`.
- The phosphor colours, picture, HUD and bloom stay the toy's.
- Sonar is the first caller; the Oscilloscope is the reference and moves next.
- The menu's TV (`menu/crt.ts`) is a stills player, not this.
- Front: `crt-fx.ts`.
