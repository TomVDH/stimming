# shaderbench/

Workbench for the shared effects (`docs/plans/shared-shaders.md`). `noindex`.
This file holds the rules. How to use the collection, with code: `docs/guides/shader-bench.md`.

- Notes on one card (its scene, its picks, its figures): `docs/reference/bench-cards.md`. A fact about one card goes there, never here.
- Every card's files, signals and knobs: `docs/reference/modules.md`, written by `node tools/benchdocs.mjs`. Run it after a front, a card or a system changes; `tests/benchdocs.test.mjs` fails when it is out of date.
- The standard is `docs/plans/fx-front.md` (stimming-fyw3). `tests/fx-standard.test.mjs` holds it: its `OWED` lists name what does not meet it yet, and may only shrink. Take a card off a list in the commit that fixes it; never add one.
- One file, one job:
  - `cards.js`: each card's data. Its header names every field. No flags: a new field needs a line there and in the test.
  - `frame.js`: loads a card on first open, sizes, sets, shows, plays and compares it. It owns the canvas.
  - `<name>bench.js`: one card's picture. It exports `make(canvas, ctx)` and returns `{ size, set, show }`, plus `play`, `step`, `clear`, `gust`, `warm`, `dispose` and `splits` where it has them. An effect with two backends gets `ctx.backend` and a canvas for each.
  - `bench.js`: the shared shader for the cards with no file of their own; `sharedcard.js` shows it to the frame.
  - `values.js`: a side's values (knobs, module default, effect off, a toy). `panel.js`: the panel. `rows.js`: the rows that are more than knobs (Daytime, Water).
  - `drag.js`: one pointer drag (`dragOn(canvas, move)`). A card whose drag turns or tilts the picture uses it; a card that grabs an object keeps its own code.
  - `wiring.js`: the Wiring tab's facts, diagram and markup, read from the fronts and the systems. A card with no wiring in its front has no tab. A system card shows its whole system: the drivers above, the modules below.
  - `filmdata.js`: the Film card's frame rates and shutter angles. `figs.js`: the figures beside the knobs. `testchart.js`: the test chart. `gradechart.js`: the grading chart. `lensart.js`: the traced lens drawings, written by `node tools/lenstrace.mjs`; do not edit it. `compare.js`: the Copies data. `tips.js`: the quick tips.
- To add a card: its data in `cards.js`, its file with `make()`, its module in `FX` in `tools/stackaudit.mjs`. `index.html` and `page.js` need no change.
- The old harbour scene (the dockyard diorama and the quay stage) is retired and its files are gone (stimming-siye; Tom, 2026-12-24). A card opens on Albedo and falls back on its own scene.
- A knob is the module's, or the lab's when the card lists it in `lab`. A module knob comes from the module's Dev rows through `bare()` or `row()`.
- The picker groups the cards in families (`FAMILIES`; Tom, 2026-12-19): Systems first, then the other families, then Plain (`pickerGroups()` in `home.js`). The bar walks them in that order, one at a time. `?m=<id>` opens one.
- The picker has a search field. It matches a card's name, family, role and backends. Each card shows its role and backends under its name. Arrow keys walk the cards; Enter in the field opens the first match.
- Tile pictures: `shaderbench/tiles/<card id>.webp` (448 x 252) and `tiles/index.json`, the list of cards that have one. The home and the picker show a picture only for a listed card. To make them: capture each card's picture at 16:9 as `<id>.png` in one folder (the in-app pane's zoom, with the pane in view; no Playwright), then `node tools/benchtiles.mjs <folder>` (needs `cwebp`). Capture a card again when its look changes.
- More has three groups: Views (All modules, All checks), Docs and Benches. A doc link opens the file on GitHub, which draws the markdown. A new guide or reference gets a link there; `tests/shaderbench-home.test.mjs` checks that each file exists.
- The bar has the page switches on a card: WebGPU or WebGL2 (the `gl` flag) and Dev (the `dev` flag). A card's file reads the flags when it loads, so a switch loads the page again (`flagsAfter()` in `home.js`). `forceGL()` of `shared/backend.ts` sets the backend that each card opens on: Zen and Firefox open on WebGL2.
- The facts line comes from `cardFacts()` in `home.js`: role, family, systems, backends, toys. The family and a system open that place on the home; the toy counts open the Toys tab.
- A card that loads, cannot draw or did not load shows that over its picture (`frameStatus()` in `frame.js`, `#state` in `index.html`, its styles in `page.css`). A failed card has Try again (`frame.retry()`); after a second failure the button reloads the page. The panel does not repeat that line.
- With no `?m=` the bench opens on the home (`home.js`; Tom, 2026-12-26: "Build the home"): the systems first, then a tile for each card. It is text only and draws no frame. `homeHtml()` reads the cards, the fronts and `data.json`; write no name by hand.
- Lens is the pattern for every card (Tom, 2026-12-19: "what we do here in the Lens Lab is going to be the absolute pattern going forward"):
  1. One effect, one front, one card. Two backends draw one picture; Compare puts WebGL2 beside WebGPU and shows no seam.
  2. One amount for each part of the effect, always in view; 0 is off. Its own settings stand under it and hide at 0 (`parts` in the front).
  3. A preset (`loads` or a gallery style) sets every amount. A light or object with its own settings says so, and one press gives them back.
  4. A group opens with a figure that names the parts; a name leads to its control (`data-go`).
  5. Labels are the standard technical terms, and units stand beside the number.
  6. A part at 0 costs no pass. A pass with nothing to blend is one copy. Nothing draws again without a change. The lab frees what it makes.
  7. Tests hold what the picture depends on: each amount off at 0, the round trips, the limits. No test reads a shader's text.
- The bench draws in raw WebGL2 and three 0.170. Fire draws on its own WebGPU canvas with three 0.186.1 (`firebench.js`). The importmap maps 0.186.1 in a scope, so both load on one page.
- No prose on the page: no tab intros, no knob notes, no help lines (Tom, 2026-12-06). Labels, numbers and errors only. Tooltips are allowed (Tom, 2026-12-08: "quick tool tips for the controls for film shutter"): "pls add little tooltips for all": a quick tip shows anything in the bench panel with a title, and a dotted rule marks a label that has one. A card's `tips` puts one on each knob (and `compare`, `call` on those rows), `groupTips` on each heading, `callTips` on each pick; Camera has them all.
- Compare is the Split row, one way for every card (Tom, 2026-12-19). Left and right each take Default, Knobs, Effect off, or a toy; drag the line. A toy side is the module's defaults, the toy's numbers (`DEV_WIRES`, its audited call, `FX_PRESETS`) and the lab knobs as they stand. A card that cannot draw both sides runs a second copy on a clipped canvas, from the same start and the same seed.
- A knob off its default lights; a click on its name resets it. On a Dev-style card the resting place is neutral, so a lit name is a knob that shows in the picture; a tick marks the module's default.
- Labels are technical and standard (Tom, 2026-12-19; `docs/standards/shared-fx.md`). They live in the module's rows and in `cards.js`; never list them here.
- `sheet: true` gives a card the Dev sheet's style: groups as `.sg-dev-gh`, one open at a time, each with Reset. Its data: the front's `sections`, `names` and `neutral`; the card's `figs` (figures), `model` (the open version's own numbers, for Reset and Copy), `modes` (the settings a pick brings, in a marked block), `marks`, `nameTips`, `nameGroups`. Film is the pattern. Every card wears it (stimming-emt0).
- The cards of the shared shader have one Play clock; it stops when the card closes.
- A WebGPU card loads on first open. Its loop runs only on Play, while its card is open.
- Each card has three tabs, four with `?dev`. Wiring: what the module takes and gives, from its front. Tune: its own test scene and knobs, with a tick per toy value. Toys: each toy that loads it and the values it passes (a wired toy shows its numbers per setting, as levels 5 · Low: 3; a run-time value reads "varies", with its code in the tooltip); a click on a row picks the toy on the card and opens Tune, the ↗ opens the toy. Copies, with `?dev` only (Tom, 2026-12-06): side-by-side checks (Compare) and own copies found in toys.
- More holds All checks (every check, Sky included). All together is retired (stimming-5kr3; Tom, 2026-12-26): the Sky and weather card in the Systems family takes its place, with a switch for each module that joins the system. The glass check still draws `shared/environment.js` on a harbour scene that the page never shows.
- A check runs a toy's own copy (left) beside the shared module (right), raw WebGL2 or a three.js `ShaderMaterial`, with a difference readout.
- A new shared effect in `shared/` gets a card. `node tools/stackaudit.mjs --write` writes `data.json`. A card's module file must be in the `FX` list in `tools/stackaudit.mjs`, or its Toys tab stays empty. A file that a toy reaches only through `shared/devrows.js` is not a use.
- The look is the toy desk's: `../accesslab/desk.css` tokens, one bar, a facts line, the control grid, hairline rows. The page leads with the picture. Its grid is the kit's `.bench` in `desk.css`: picture left, a 340 px knob aside right; on a phone, picture on top.
- A card's Run row (Play, Pause, Step, its readout) pins at the top of the panel while the knobs scroll, so Play is never hidden under the header (Tom, 2026-12-08). The row carries `pin`; the panel's cards sit inside its `.ctl`, so the row can stick the whole way down.
- `fxHash()` (console, async) redraws and returns a checksum of the visible canvas, `hash:WxH`. Run it twice on a no-change task: the strings must match. Pause a running card first (Play off), or its gas or sea moves between calls. A WebGPU or still-loading card can read blank (300x150): wait for its first frame. Baselines, 2026-12-19, 1280x800: Daytime `8c5e1d48`, Clouds `8a61b1d6`, Flare `9ee43809`, Weather `f2bb0839`, World precipitation `b9a0e073`, Smoke `e5d49763`, Pane drops `be9c459f`. The frame of `stimming-fyw3` gave the same strings as the lab before it.
- A toy adopts a shared effect in its own chat, never from here.
- Controls are the real Signal Stim `sg-` parts from `shared/signal.css`, 44 px tall, inside `.sg-ui`. Never a hand copy (`DESIGN.md`, The Lab Voice Rule).
- A trial page goes in `spikes/` (`noindex`), never beside the cards.
- The new scenes are in `scenes/` (plan: `docs/plans/fxlab-scenes.md`); their page is `scenes/spike.html?scene=<id>`. Its Version switch (V) shows earlier versions, built from git by `node tools/scenewas.mjs` into `scenes/was/` (git-ignored). Add a version there as a label and a commit.
