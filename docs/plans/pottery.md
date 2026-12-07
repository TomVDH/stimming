# Pottery wheel: pull the clay tall until it folds: plan

Status: active · Bean: `stimming-ouvo`

## Context

Idea 291 "Pottery wheel" in `docs/toy-ideas.md`: pull the clay up; off-centre, it wobbles and folds.
Tom kept it on 2026-12-06 (`docs/toy-shortlist.md`, epic `stimming-p0bu`). It starts in Slate.
Lathe (idea 290, `docs/plans/lathe.md`) runs in a sibling session. The two toys share no code.
Lathe is a dim workshop, hard wood and a cutting chisel. Pottery wheel is a bright studio, wet clay and hands that stretch.

Tom's choices (2026-12-06):
- The action: pull it tall. Hold and drag up; the wall rises taller and thinner until it wobbles and folds.
- The view: close 3D, a little from above. The clay fills the middle on a warm plain backdrop.
- The cause: your hand drifts. Drift off the centre line and the clay goes off-centre; the rim swings round. A hard yank adds some wobble.
- The loop: the wall folds and slumps into a wet heap. Tap for a fresh lump. A pencil mark on a ruler shows the best height.
- The build: real 3D on three.js.

My calls (Tom said go; correct any of them):
- Id `pottery`, name "Pottery wheel". No Dutch name until Tom gives one.
- Stack type: Scene. three.js 0.170, TypeScript in `pottery/src/`.
- Size M. Target well under 2.5 MB. No downloads: the clay is drawn in code.
- No sound in the MVP. Each sound layer waits for Tom to name it.
- Idle: the wheel slows to a stop; the loop sleeps.

## Rules that bind this work

- Toy work commits on `main` in the shared checkout through `tools/commit.sh`. `toys.json` goes in as hunks.
- One visual change per step. Tom judges each step live before the next one starts.
- The Slate tile in `index.html` is a menu change: its own bean, Tom's yes.
- No edit in `shared/`. No code shared with Lathe.
- Never start a server or a browser. Check in the in-app pane on Tom's `localhost:8000`.

## Model

The clay is a stack of rings, bottom to top (about 48 rings).
Each ring has a height, a radius, a wall thickness and a centre offset.
A pull takes the rings under the hand up: the wall gets taller and thinner, and the clay volume stays the same.
Sideways drift of the pointer and a fast pull push the rings near the hand off-centre.
The offset turns with the wheel, so the rim swings round. It grows when the wall is tall and thin.
Past a limit the wall buckles: the top rings fold over, then the whole wall slumps.
The mesh is a turned surface rebuilt from the rings each frame while the clay moves.

## Files

New, all under `pottery/`:

| File | Holds |
|---|---|
| `index.html`, `tsconfig.json` | Page with the 0.170 importmap word for word from `docs/standards/code.md`; tsconfig as `fakecash/tsconfig.json` |
| `src/main.ts`, `setup.ts`, `state.ts`, `loop.ts` | Boot, renderer, state, frame loop with sleep |
| `src/input.ts` | Pointer to hand: hold, pull height, drift from the centre line, pull speed |
| `src/clay.ts` | The rings, the pull, volume, offset, wobble, fold. Pure: gets `tests/pottery-clay.test.mjs` |
| `src/pot.ts` | The turned mesh from the rings |
| `src/ui/bar.ts` | Bar spec for `initPage`: Reset |

Also: `toys.json` entry with `"slate": true`, `docs/toys/pottery.md` from `_template.md`, this plan.

## Steps (Tom judges each one)

1. **Scaffold and the pull.** Page, shell, bar, camera, Dev POV rows. A grey wheel head that spins and a plain clay lump. Hold and drag up to pull the wall taller and thinner. No wobble, no fold, plain light.
2. **Off-centre.** Sideways drift and a hard yank push the clay off-centre. The rim swings round with the wheel.
3. **The fold.** Past the limit the wall buckles, folds over and slumps into a wet heap. Tap for a fresh lump.
4. **The best mark.** A ruler beside the wheel; a pencil mark at the best height, kept in `stimming.pottery.best`.
5. **Wet clay.** Grey clay, slip shine, throwing rings, finger marks from the pull.
6. **The wheel and the studio.** Wheel head and splash pan in real materials; a bright plain studio in soft daylight.
7. **Hardening.** Spin-down and sleep, reduced motion, hidden tab, three pane sizes, perf budget, clean console.
8. **Toy doc and tile.** `docs/toys/pottery.md` complete. The Slate tile on its own bean with Tom's yes.

Later, only when Tom names them: sound layers, a shelf of kept pots.
