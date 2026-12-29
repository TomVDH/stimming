# Shared FX: one module front, one card frame

Status: active (Tom's yes, 2026-12-19) · Bean: `stimming-fyw3` (epic `stimming-vmj5`)

## Context

Tom, 2026-12-19: "I am noticing divergence and not quite clean modularization and set up of our shared fx cards".

The shared effects grew one at a time. Each card got its own wiring, its own knobs and its own set of features, and toys keep effect values in three places. The result we want: every shared effect has the same front, every card works the same way, what Tom tunes on a card is what a toy gets, and a test stops new drift.

This resumes the FX lab strand of FX ONE (`stimming-vmj5`, `docs/plans/fx-one.md`, paused 2026-12-07). The r187 move and three-vs-ours stay paused.

| Step | Bean |
|---|---|
| 1 to 3: beans, frame and guard, Film | `stimming-fyw3` |
| 4 Light and lens, Post | `stimming-ntro` |
| 5 Sky and weather | `stimming-iqo7` |
| 6 Water, Fire and smoke | `stimming-hhw0` |
| 7 Glass, Matter | `stimming-62n2` |
| 8 Close | `stimming-odns` |
| Toys, one per chat | `stimming-81l4` |

### Measured 2026-12-19

| Fault | Where |
|---|---|
| 16 near-identical load / size / show / play blocks for 17 cards; the other 13 share one shader with an `if` per card | `shaderbench/index.html` 1627 to 2046, `shaderbench/bench.js` |
| Flags (`gpu`, `own`, `film`, `post`, `anim`, `half`) decide what a card may do | `shaderbench/cards.js` |
| 13 of 30 cards take no knobs from `DEV_ROWS`. Water: `sets` 0.35 on the card, 0.5 in the rows; `rings` against `rain` | `shaderbench/cards.js`, `shared/devrows.js` |
| One Dev row loads five effect modules | imports of `shared/devrows.js` |
| 12 cards have Standard / Own; 7 have a fixed Compare entry | `shaderbench/cards.js` |
| Toys tab empty on 6 cards: their 5 files are not in the `FX` list | `tools/stackaudit.mjs:411` |
| Film stocks, sensors, weave, flicker, Bulb and Expose exist only in the lab | `shaderbench/filmbench.js` |
| 109 toys use a shared effect, 93 show no shared Dev rows | toys |

## Tom's decisions (2026-12-19)

1. Cards, knobs, module files and toys are all in scope: modules and cards first, then pilot toys, then toy by toy in their own chats.
2. The picture may change where it gets better. Tom looks at each.
3. Knobs and defaults live with the module. A toy's own values live only in `FX_PRESETS`.
4. A WebGL2 and WebGPU pair is one effect with two backends: one set of knobs, one card with a switch.
5. Every effect exports the same front; the inside is free. A file moves to TypeScript when it is touched.
6. Every card: module knobs split from lab knobs, Compare on the picture, a filled Toys tab.
7. Albedo by default (Tom, 2026-12-21; it was the dockyard); an effect that cannot be judged there keeps its own scene.
8. Merge: Film (Camera, WebGL, finish), Fog (volume, rushing), Screen light (GI, reflections), Water (lake, ocean). New: Sky, 2D fluid, and Cloud deck as a model on Clouds.
9. The picker groups cards in families.
10. A card shows only what toys can use. Film takes in stocks, weave and flicker, digital sensors, Bulb and Expose.
11. Pilots: Star Chart, Planetarium, Deep Field, Albedo, Flare stack, Sonder. Sonder tries Screen light, Bokeh and Film.
12. The standard is set now; Sonder's new twins land on it. They reached `main` on 2026-12-19: `sky-tsl.ts`, `water-tsl.ts`, `precipfield-tsl.ts`.
13. Copies go in this order: output curve (16 toys), sky (26), then smoke, clouds and fire (11).
14. Replaced files are deleted; files waiting for a first toy stay.
15. All together stays until the cards are done, then becomes the Mix view.
16. The 64 "Dev rows" beans fold into one bean with a list.
17. A failing test holds the standard. Opus designs, Sonnet rolls out. Tom looks at each effect in the pane.

## Design

### Module front

Each effect exports one object beside its code; type in `shared/fx-spec.ts` (types only, no runtime cost).

```ts
export const FILM_FX = {
  id: 'film', group: 'Film',
  defaults: FILM_DEFAULTS,               // the one place a default number is written
  rows: [['fps', 'Frame rate', 10, 60, 1, FILM_DEFAULTS.fps, 'hint'], ...],  // today's DevArg shape
  backends: { webgl2: 'film-gl.js', webgpu: 'film-tsl.js' },
} satisfies FxSpec;
```

- For a pair, the front sits in one renderer-free file (`film.ts` is the pattern); both backends read it.
- `shared/fxrows.ts` (new, imports only `fx-presets.js`): `fxValues(FX, toy)` gives default, then `FX_PRESETS`, then the stored Dev value; `fxRows(FX, values, onChange, opts)` gives the Dev group. They generalise `filmValues()` and `filmRows()` in `shared/film-dev.js` and reuse `moduleRows()`'s options.
- `shared/devrows.js` keeps `DEV_ROWS` as a list built from the fronts, so the toys that call `moduleRows('glow', ...)` today keep working. It goes when the last one has moved.
- `DEV_WIRES` keeps only formulas. A toy's `fixed` numbers move to `FX_PRESETS` when that toy adopts the front, never before, so the number is never in two live places.

### Card frame

- `shaderbench/frame.js` (new) owns what the 16 blocks repeat: load on first open, size, `set`, `show`, `play`, loading and error note, run buttons, compare split, reduced motion, hidden page.
- A card file exports `make(canvas, ctx)` and returns `{ size, set, show }` plus optional `play`, `step`, `draw`, `actions`, `readout`. The benches already return this shape, so most need an import change only.
- Cards load with `import()` on first open, not all at page load.
- Card data: `{ name, family, fx, scene, lab, load }`. `fx` is the module front; `lab` holds scene knobs only; `scene` is `dockyard` or a named own scene. The six flags go.
- Panel order: Backend (pairs only), Model, Compare, Module knobs (off-default values in the accent, a click on the label resets), Lab knobs. Real `sg-` parts, labels and tooltips only.
- Compare: left and right each pick Default, Knobs, Off, or a toy from `FX_PRESETS`. A card with a simulation runs two with one seed.
- The shared shader in `bench.js` runs behind the frame as one adapter first. Its cards move to their own files when their family's turn comes.

### Families (27 cards)

| Family | Cards |
|---|---|
| Film and camera | Film, Spacecraft camera, CRT screen |
| Light and lens | Lens, Glow, Bokeh, Flash guard, Scene GI, Screen-space GI and reflections, Gobo |
| Post | Grade, Output, Bloom, grade and depth of field |
| Sky and weather | Sky, Daytime, Clouds (light, deck), Weather, World precipitation, Fog (banks, rushing) |
| Water | Water (lake, sea) |
| Fire and smoke | Fire, Smoke, Jet exhaust |
| Glass | Pane drops |
| Matter | Opal, Photon2D, Volume noise, 2D fluid |

## Steps

Each step has its own bean under `stimming-vmj5` and ends with Tom's look. Steps 1 to 3 run on one worktree, `feature/<bean>`, with a PR and `/code-review` (`shared/AGENTS.md`).

1. **Beans and docs.** Update `docs/plans/fx-one.md` (30 cards, new decisions, unpaused strand 2) and `docs/standards/shared-fx.md` (module front, card rules). Re-point `iyb9`, `wnl4`, `cqs5`, `rjlo`, `w1nv`, `149o`, `c4o4`, `abya`, `ulkz`, `h0i6`; scrap the per-card stage beans the dockyard made stale, with a reason. Fold the 64 children of `5dri` into one list. Send the module front to the Sonder lead chat for its new `sky-tsl.ts`, `water-tsl.ts` and `precipfield-tsl.ts`.
2. **Card frame and the guard.** `shaderbench/frame.js`, card data without flags, families in the picker, Compare pickers, the missing files in `tools/stackaudit.mjs`. `tests/fx-standard.test.mjs` with an exceptions list. No effect code changes: `fxHash()` stays the same on every still card.
3. **Film, end to end.** `FILM_FX`; one Film card; stocks, weave, flicker, sensors, Bulb and Expose move from `shaderbench/filmbench.js` into `film.ts`, `film-tsl.ts` and `film-gl.ts`, all off by default. The new rolling shutter key is `rollShutter`, because `roll` already means roll-off in saved presets. Pilots in order: Star Chart, Planetarium, Deep Field, Flare stack.
4. **Light and lens, Post.** Lens, Glow and Volume noise on Star Chart; Grade and Output on Deep Field. Screen light and Bokeh wait for Sonder's lead chat to adopt them, with Film.
5. **Sky and weather.** New Sky card (Scattering, Classic); Cloud deck as a Clouds model; one Fog card. Pilots: Albedo, then Sonder for Sky and Precip.
6. **Water, Fire and smoke.** One Water card; a sea change follows `docs/sea-versions.md`. Pilots: Flare stack, then Albedo.
7. **Glass, Matter.** Glass rain takes in `stimming-fz7i` (the toys' glue moves into the module); 2D fluid card. No pilot among the six: toys adopt later.
8. **Close.** Delete replaced files after a last import check (`crestspray.ts` first; `noise.js`, `pointer.js`, `wheelpass.js` only if nothing uses them). Cut `shaderbench/AGENTS.md` to rules, as card facts now live in the card data. All together becomes the Mix view (`xrhw`). Open one rollout bean for copies and Dev rows.

**Rollout after the plan:** one toy per chat, in decision 13's order. Final-slate toys get Dev rows and presets only, never a changed look.

**Who:** Opus does steps 1 to 3, every shader change and every review. Sonnet sessions do the plain moves in 4 to 7: rows into fronts, card files onto the frame, TypeScript moves, docs. One writer per file.

## Added by Tom while step 3 ran (2026-12-19)

- Film takes in a lens, real stocks and a digital sensor (bean `stimming-mdz9`). The first Film card's stocks gave way to data-sheet ones.
- Every card: technical labels, the Dev sheet's style, a Reset per group, marked mode settings, figures. The rules and his words: `docs/standards/shared-fx.md`, FX lab cards. Labels are done on every card; the rest goes card by card.
- A professional test scene gets a Q and A first (`stimming-nbht`). The Film card's test chart is its first part.
- One Lens card takes in the Flare module, and Film keeps the medium (bean `stimming-8iij`; Tom: "Build the Lens card"). The cards stand in the order light travels: Lens, Film, Grade. Grade took in tone mapping, today's Output (bean `stimming-rh6k`, Tom, 2026-12-20). Bokeh joins Lens later.
- Lens takes the methods of Lens Sim and Lazy Composer in full, as our own code (Tom: "We are not copying but we're taking direct engineering from it -- fully").
- Lens is the pattern for the other cards (Tom: "the absolute pattern going forward"); `shaderbench/AGENTS.md` lists its seven rules. Diffraction spikes are simulated (`shared/starburst.ts`).

## Critical files

- Shared: `shared/fx-spec.ts`, `shared/fxrows.ts` (new), `shared/devrows.js`, `shared/fx-presets.js`, `shared/film-dev.js`, then each effect's own file
- Lab: `shaderbench/frame.js` (new), `shaderbench/index.html`, `shaderbench/cards.js`, `shaderbench/bench.js`, `shaderbench/*bench.js`, `shaderbench/stages.js` (reused)
- Checks: `tools/stackaudit.mjs`, `tests/fx-standard.test.mjs` (new), `tests/fxlab-cards.test.mjs`, `tests/devwires.test.mjs`, `tests/fx-presets.test.mjs`

## Risks

- Sonder is live on many branches. Its lead chat agrees before anything here edits `three-post.ts` or a twin it made.
- Adding a front to a module used by many toys (Output, 60; Glow, 52) adds about 1 KB to each. Check the size of one small toy before and after.
- Approval of this plan is the yes for adding fronts in `shared/`. A changed look, a changed default or a deleted file still gets its own yes.

## Verification

1. `npm run build`, `npm run check`, `node --test tests/*.test.mjs`.
2. `tests/fx-standard.test.mjs` fails on: a default written twice, a pair with different row keys, a card with no front, scene, family or Compare, or a Toys tab with no data. Its exceptions list may only shrink, and is empty at step 8.
3. `fxHash()` on each still card before and after step 2; the strings match.
4. In the pane on `:8000`: every card opens, plays, pauses and compares with no console error; Backend switch shows both pictures; 1280 x 800, 375 x 812, 812 x 375; reduced motion starts paused.
5. Each pilot with `?dev`: the Dev group shows, Copy FX gives the JSON, and the toy matches its card at the same values. I open the card, then the toy, and Tom says yes before the next effect.
