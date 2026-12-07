# Lathe: free turning at a wood lathe: plan

Status: active · Bean: `stimming-jm7i`

## Context

Idea 290 "Lathe" in `docs/toy-ideas.md`: hold a chisel to spinning wood; shavings fly.
Tom kept it on 2026-12-06 (`docs/toy-shortlist.md`, epic `stimming-p0bu`). It starts in Slate.
Pottery wheel (idea 291) runs in a sibling session. Lathe shares no code with it and keeps a hard, cutting, mechanical feel.
The closest built toy is Spark wheel. Lathe must not read as Spark wheel with wood.

Tom's choices (2026-12-06):
- What pulls him back: the shape, the shavings and the feel of the chisel biting. All three.
- View: close 3D, lit wood on a real lathe, seen a little from above and in front.
- Free turning. No target shape, no score. Reset gives a fresh blank.
- "Go" on the proposals below.

My calls (Tom said go; correct any of them):
- Id `lathe`, name "Lathe". No Dutch name until Tom gives one.
- Stack type: Scene. three.js 0.170, TypeScript in `lathe/src/`.
- Control: the pointer is the chisel tip. Hold to cut. Left and right travel along the piece; up and down set the depth.
- The wood bites back: a deep cut slows the spin, the tool chatters; too deep and the tool catches, with a jolt and a torn patch.
- Three woods in the bar: pale beech, dark walnut, a wild burl. Each cuts a bit differently.
- A small dim workshop, one warm practical lamp, fine dust in its light. No neon.
- Shavings: long curls from light passes, short chips from deep cuts, dust from a catch. They pile on the bed; Reset clears them.
- Idle: the lathe spins down and stops; the loop sleeps.
- No sound in the MVP. Each sound layer waits for Tom to name it.
- No downloads. Grain is drawn in code. Target size well under 2.5 MB.

## Rules that bind this work

- Toy work commits on `main` in the shared checkout through `tools/commit.sh`. `toys.json` goes in as hunks.
- One visual change per step. Tom judges each step live before the next one starts.
- The Slate tile in `index.html` is a menu change: its own bean, Tom's yes.
- No edit in `shared/`. No code shared with Pottery wheel.
- Never start a server or a browser. Check in the in-app pane on Tom's `localhost:8000`.

## Model

The piece is a profile: radius `r[i]` at N stations along the axis (N about 400).
A cut lowers `r[i]` under the tool tip to the tip's radius; removed volume per frame sets the shaving type and the load.
The mesh is a turned surface rebuilt from the profile, only over the stations a cut touched.
Load (removed volume per second) slows the spin and drives chatter. Load over the wood's limit is a catch.

## Files

New, all under `lathe/`:

| File | Holds |
|---|---|
| `index.html`, `tsconfig.json` | Page with the 0.170 importmap word for word from `docs/standards/code.md`; tsconfig as `fakecash/tsconfig.json` |
| `src/main.ts`, `setup.ts`, `state.ts`, `loop.ts` | Boot, renderer, state, frame loop with sleep |
| `src/input.ts` | Pointer to chisel: tip position on the tool rest, hold, depth |
| `src/profile.ts` | The radius profile, the cut, removed volume. Pure: gets a `.test.mjs` |
| `src/piece.ts` | The turned mesh from the profile, partial rebuilds |
| `src/ui/bar.ts` | Bar spec for `initPage`: Wood choice, Reset |

Also: `toys.json` entry with `"slate": true`, `docs/toys/lathe.md` from `_template.md`, this plan.

## Steps (Tom judges each one)

1. **Scaffold and the cut.** Page, shell, bar, camera, Dev POV rows. A grey block lathe and a plain blank that spins. Hold and move to carve the profile. No wood look yet.
2. **Wood grain.** Beech grain drawn in code: long grain on the sides, end grain on the faces, a fresh cut brighter than the old skin.
3. **The bite.** Spin slows with load; the tool and the view chatter on a deep cut; a catch jolts and tears a rough patch. One part per pass. Built: spin slows with load; chatter; the catch. Tom, 2026-12-06: "Good, bite done".
4. **Shavings.** Curls, chips and dust by cut depth; they fly off the tool, fall and pile on the bed.
5. **Woods.** Tom, 2026-12-06: "a whole arrangement of different kind of woods -- including forbidden, strange, and ancient, unfathomable woods". Fifteen on a Wood tray, one per pass, each judged by Tom. Real: beech, walnut, burl, spalted maple, olive, ebony. Strange: bog oak, petrified wood, ember wood, amber heart. Forbidden: weeping heartwood, watching burl, star wood, ringless wood, elder heartwood. Built: beech, walnut, burl, spalted maple, olive, ebony, bog oak, petrified wood, ember wood, amber heart, weeping heartwood, watching burl, star wood, ringless wood, elder heartwood. All fifteen built; Tom, 2026-12-06: "Good, woods done".
5b. **Tools.** Tom, 2026-12-06: "offer us a selection of tools". A Tool tray, one tool per pass, each with its own steel and nose: spindle gouge, roughing gouge, skew chisel, parting tool, scraper. Built: all five.
6. **The lathe.** Headstock, tailstock, tool rest, bed and chisel in real materials.
7. **The workshop.** The room, one warm lamp, dust in its light.
8. **Hardening.** Spin-down and sleep, reduced motion, hidden tab, three pane sizes, perf budget, clean console. Checked 2026-12-06: idle sleep stops the loop; hidden tab stops it; reduced motion by code (the pane cannot set it); 1280, 375x812 and 812x375 fit; context restore lost the reflection room, fixed; slow-frame step added; the 5 s run-down stays (Tom: "Keep 5 s"). Open: the favicon 404 (no menu icon yet, step 9); cold load and live frame rate for Tom.
9. **Toy doc and tile.** `docs/toys/lathe.md` complete. The Slate tile on its own bean with Tom's yes. Tile on the Slate with icon round 1, A live until Tom picks (stimming-9lup).

Later, only when Tom names them: sound layers.
