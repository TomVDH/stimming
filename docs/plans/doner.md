# Döner: shave the spit, pack a dürüm: plan

Status: active · Bean: `stimming-izz4`

## Context

Tom, 2026-12-06: "we want a doner spinning toy where we can shave off meat and pack a durum kebap".
A new Lab toy from Tom's own words (not from the shortlist; no idea number; no doner in Cut).

Tom's choices (2026-12-06):
- The heart is the shaving. Packing the dürüm is a short finish of a few taps.
- Close on the spit: a tight, dim view of the grill and the board. No shop around it.
- Long knife strokes: drag down the face of the cone; each stroke cuts one thin sheet that curls and drops. The heater browns the side that faces it: a fresh spot gives a brown crisp slice, a spot just cut gives a pale one until it comes round again.

My calls (correct any of them):
- Id `doner`, name "Döner". No Dutch name or IPA until Tom gives one.
- Stack type: Scene. three.js 0.170, TypeScript in `doner/src/`. The meat is a lit solid that changes shape, as Lathe's piece.
- The spit turns at real speed or slower: one turn in about 20 s.
- Slice thickness: a thin sheet by default; a stroke that drifts toward the spit cuts thicker. Tuned in Dev.
- Pack is one bar action (P) whose label steps: Bread, Meat, Roll, Wrap. Each tap plays one step on the board. The camera eases down to the board while packing, then back. The packed dürüm slides off on the next Bread.
- Reset (R): a fresh cone; the tray and board clear.
- No sound until Tom names each layer. No salad, sauce, drips or smoke until Tom asks.
- No downloads. Meat, bread and foil are drawn in code. Target well under 2.5 MB.
- Shelf: Lab. `series`, `slate` and `stage` stay null until Tom says (ask at the tile step).

## Approaches

| Approach | Trade-off | Pick |
|---|---|---|
| Scene toy that copies Lathe's frame (setup, loop with sleep, view with Dev POV rows, bar, shavings physics) and adds a 2D meat grid | Proven feel and code; the grid is new work | Yes |
| Canvas 2D side view of a spinning cone | Light, but no lit 3D meat; reads as a cartoon, not Lathe-grade | No |
| Shared module out of Lathe's profile and shavings | Needs its own bean and Tom's yes in `shared/`; Lathe's cut is axisymmetric, the döner's is not | No |

## Model

- The cone is a grid in spit space: radius `r[h][a]` over about 96 heights × 192 angles. Real döner shape: wider at the top, on a vertical spit.
- Brown `b[h][a]` in 0..1. A cell gains brown while it faces the heater (world angle within about ±60°). A cut sets `b` to 0 and lowers `r`.
- A stroke cuts the cells along its path to the knife depth. The removed sheet carries the `b` of its cells, so its outer face shows the crust.
- The meat mesh rebuilds only the rows and columns a cut touched.

## Files (all new, under `doner/` unless noted)

| File | Holds |
|---|---|
| `index.html`, `tsconfig.json` | Copy of `lathe/index.html` (importmap word for word from `docs/standards/code.md`) and `lathe/tsconfig.json`, names changed |
| `src/main.ts`, `setup.ts`, `state.ts`, `loop.ts`, `view.ts` | Boot, renderer and intro, state, frame loop with sleep, camera with Dev POV rows. Patterned on `lathe/src/` |
| `src/cone.ts` | The grid, the heat, the cut. Pure: `tests/doner-cone.test.mjs` |
| `src/meat.ts` | The meat mesh from the grid, partial rebuilds; later the meat shader |
| `src/knife.ts` | Pointer to stroke; the long knife in hand |
| `src/slices.ts` | Sheets that curl, fall and pile in the tray. Patterned on `lathe/src/scene/shavings.ts` |
| `src/wrap.ts` | The dürüm steps on the board |
| `src/scene/grill.ts`, `src/scene/world.ts` | Spit, top cap, drip tray, heater; counter and board; lights |
| `src/ui/bar.ts` | Bar spec for `initPage`: Pack, Reset, Settings, Dev rows. Patterned on `lathe/src/ui/bar.ts` |
| `docs/plans/doner.md` | This plan |
| `docs/toys/doner.md` | From `docs/toys/_template.md` |
| `toys.json` | One entry, every field in order, nulls for unknowns; committed as hunks |

Shell imports as Lathe: `initPage`, `stage`, `pageReady`, `whenVisible`, `onReducedChange`, `reduced`, `pixelRatio`, `onQuality` from `shared/stim.js`; `intro` from `shared/intro.js`. No edit in `shared/`.

## Steps (Tom judges each one live before the next)

0. **Bean and plan.** Done: `stimming-izz4`, this file.
1. **Scaffold and the cut.** Page, shell, bar, camera, Dev POV rows. A grey cone on a turning spit. Drag down to shave; plain strips drop. Scaffold commit holds page, source, `toys.json` entry, toy doc, plan, bean.
2. **The heat.** A heater panel glows behind the cone. The crust browns on the side that faces it; a cut spot stays pale until it comes round.
3. **The meat.** Stacked meat drawn in code: brown crisp crust with dark edges, pale pressed layers inside, fat glisten.
4. **The slices.** Sheets curl as they come off, fall, land in the tray and pile up. Brown crisp ones and pale ones.
5. **The dürüm.** Pack (P): Bread, Meat, Roll, Wrap on the board, one tap each. Meat comes from the tray.
6. **The grill.** Spit, cap, drip tray and heater in steel; the counter and board; one dim warm close scene.
7. **Hardening.** Sleep after 60 s (the spit eases to a stop), reduced motion (the spit stops 3 s after the hand stops), hidden tab, three pane sizes, perf budget, clean console.
8. **Toy doc and tile.** `docs/toys/doner.md` complete. The Lab tile on its own bean with Tom's yes; ask Tom for series and Slate.

Later, only when Tom names them: sound layers, salad and sauce, fat drips, smoke.

## Rules that bind this work

- Commit on `main` through `tools/commit.sh`; `toys.json` as hunks built from `git show HEAD:toys.json`. Message `Döner: what (bean-id)`. Commit and push each verified step.
- One visual change per step. Keep what Tom approved.
- Never start a server or a browser. Check in the in-app pane on Tom's `http://localhost:8000/doner/`.
- Touch only this toy's files. No code shared with Lathe through `shared/`; patterns are copied.

## Verification (each step)

- `npm run check`: 0 errors. `node --test tests/doner-cone.test.mjs` passes (cut lowers only cells on the path; brown grows only on the heater side; a cut resets brown).
- In the pane at `localhost:8000/doner/`: console clean at load and in play; every control and gesture; 1280 px, 375 x 812, 812 x 375; reduced motion; hidden tab stops the loop; idle sleep.
- A screenshot to Tom per step; no debug code left in the toy.
