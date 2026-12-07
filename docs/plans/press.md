# Hydraulic press: crush one thing at a time: plan

Status: active, steps 9 to 16 (2026-12-06) · Bean: `stimming-llnv`

## Context

Idea 289 "Hydraulic press" in `docs/toy-ideas.md`: crush things; each one fails its own way.
Tom kept it on 2026-12-06 (`docs/toy-shortlist.md`, epic `stimming-p0bu`). It starts in Slate.
No built toy is close. Lathe (idea 290) runs in a sibling session; Press shares no code with it.

Tom's words (2026-12-06): "for sure" on the idea, then "go ahead" on the shape below.

My calls (Tom said go; correct any of them):
- Id `press`, name "Hydraulic press". No Dutch name until Tom gives one.
- Stack type: Scene. three.js 0.170, TypeScript in `press/src/`.
- One action: hold the pointer (or Space) and the ram comes down. Let go and it rises.
- The ram is slow and heavy. It slows when the thing pushes back, lurches when the thing gives, and stalls when the thing is solid.
- One thing at a time on the bed. A crushed thing stays crushed. Reset (R) puts a fresh one in.
- Things, one per step, each with its own failure: a drink can folds ring by ring; a wood block splits along the grain; a rubber ball squashes, then bursts; glass holds, then shatters. More only when Tom names them.
- View: front on, a little from above, the whole press opening in frame.
- No sound in the MVP. Each sound layer waits for Tom to name it.
- No downloads. Everything is drawn in code. Target size well under 2.5 MB.

## Rules that bind this work

- Toy work commits on `main` in the shared checkout through `tools/commit.sh`. `toys.json` goes in as hunks.
- One visual change per step. Tom judges each step live before the next one starts.
- The Slate tile in `index.html` is a menu change: its own bean, Tom's yes.
- No edit in `shared/`.
- Never start a server or a browser. Check in the in-app pane on Tom's `localhost:8000`.

## Model

The ram has a height and a speed. Free travel is fast; under load the speed falls with the load.
Each thing has a load curve: force against crush depth, peaks where it resists and drops where it gives.
Crush depth only grows. A small spring-back shows when the ram lifts.
The can is a fold model: the wall length stays the same; each fold takes a band of the wall and pushes it out into a crease.
Folds start one by one from the top; the crease shifts around the can in lobes for the diamond pattern.

## Files

New, all under `press/`:

| File | Holds |
|---|---|
| `index.html`, `tsconfig.json` | Page with the 0.170 importmap word for word from `docs/standards/code.md`; tsconfig as `lathe/tsconfig.json` |
| `src/main.ts`, `setup.ts`, `state.ts`, `loop.ts`, `view.ts` | Boot, renderer, state, frame loop, camera |
| `src/ram.ts` | Ram travel against the load. Pure: gets a `.test.mjs` |
| `src/can.ts` | Can load curve and fold layout. Pure: gets a `.test.mjs` |
| `src/scene/` | World, press frame, the can mesh |
| `src/ui/bar.ts` | Bar spec for `initPage`: Reset, Dev rows |

Also: `toys.json` entry with `"slate": true`, `docs/toys/press.md` from `_template.md`, this plan.

## Steps (Tom judges each one)

1. **Scaffold and the can.** Page, shell, bar, camera, Dev POV rows. A grey block press. Hold to drive the ram; a plain can resists, folds ring by ring and stays crushed.
2. **The gauge.** A pressure gauge on the press: the needle climbs, drops when the thing gives, pegs when it is solid.
3. **The press.** PBR like Bread Machine and Lathe (Tom, 2026-12-06). Two passes:
   - 3a. Painted frame, hard-chrome columns and rod, ground ram face, a worn bed plate, the gauge hose.
   - 3b. One lamp, a dim shop.
4. **The tray and the wood block.** A tray of things in the bar. A wood block splits along its grain with a crack line and splinters.
5. **The rubber ball.** It squashes flat, holds, then bursts.
6. **The glass.** It holds, then shatters to shards and dust on the bed.
7. **Hardening.** Reduced motion, hidden tab, idle sleep, three pane sizes, perf budget, clean console.
8. **Toy doc and tile.** `docs/toys/press.md` complete. The Slate tile on its own bean with Tom's yes.

More things (Tom, 2026-12-06: "we need more items with their cursing simulation"; he picked all eight below). One per step, each judged live:

9. **Brick.** On edge. It holds a big load, cracks, then crumbles: chunks fall away, the ram grinds the rest to rubble and red dust.
10. **Copper slug.** A short solid cylinder. It barrels out and flattens to a smooth disc.
11. **Clay block.** It flows out flat like dough, with a lip at the edge.
12. **Sponge cake.** It squashes a long way and only half springs back.
13. **Stack of coins.** Each coin thins and spreads; the stack splays and slides apart.
14. **Steel ball.** It never gives: the press stalls, and the ball dents the ram face and the bed.
15. **Egg.** It holds a moment, cracks, and the yolk and white spill on the bed.
16. **Capped bottle.** A clear plastic bottle of water bulges, then the cap shoots off with a spray.

Later, only when Tom names them: sound layers.
