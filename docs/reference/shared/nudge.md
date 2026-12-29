# `nudge.ts`, `nudge.css`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Nudge (Tom, 2026-12-13; bean `stimming-fbak`): one quiet hint line.
- `nudge(id, text, { glyph, when, idleMs, holdMs, once, learnt, learn })` returns `show`, `hide`, `done` and `ended`.
- A toy's `toys.json` `nudge: [{ input, text, box? }]` (four at most) runs through `nudgeToy()`, which `signal.ts` calls; the next line arms when one has gone.
- The `input` word draws How to play keycaps (`inputHTML`, exported from `signal.ts`) and says which input marks the line learnt.
- `?dev` adds a Nudge group to the Dev sheet: Show runs `nudgeShow()`.
- `when`: `'start'` (after the intro), `'idle'` (after `idleMs` with no input) or `'event'` (the toy calls `show()`).
- It shows once per visitor (localStorage `stimming.nudge.<toy>.<id>`; `?dev` ignores the mark), one at a time, in the Bar v3 voice, centred in the lower stage, as a polite live region; it lands and leaves in the bar's flash beats, picks black or white ink from the light behind it (`inkFor`: canvas pixels, WebGL read in the frame, else the page colour; `NUDGE_LIGHT` is the cut), is still under reduced motion, and does no per-frame work.
- Glyph `'azerty'` (or `'keys'`) is the keyboard; an icon name from `NUDGE_ICONS` draws that icon, for lines not about a control.
- `box: 'hold'` keeps the flash box behind the line.
- Long lines wrap, balanced, at most 640 px.
- It shows in the toy, never on the intro.
- Rules: `DESIGN.md`, The Nudge Rule.
- Balloons is the first user.
