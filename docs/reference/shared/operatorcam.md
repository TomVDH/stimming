# `operatorcam.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Operator camera (Tom, 2026-12-20: "that will become a fx card as well"; bean `stimming-njfm`), from Ten seconds: a hand that sways, a snap zoom that overshoots and corrects, a pan that comes late, a focus that hunts.
- No renderer: `makeOperator({ still })`, then `set(values)`, `snap(on)` and `update(dt, subject, { hand, fov })` give `out.yaw`, `pitch`, `roll`, `zoom`, `focus` and `hunt` for the toy's own camera and blur.
- `still` is reduced motion: no sway, and each change lands at once.
- Front: `OPERATOR_FX`; Dev group `operatorcam`.
- At its defaults the zoom, the hunt and the sway are Ten seconds' own.
- No toy uses it yet.
