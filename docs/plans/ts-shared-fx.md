# TypeScript ports that grow the shared FX

Status: active, decision 2 open · Bean: `stimming-bqdb` (epic `stimming-3s8z`)
Scope: main shelf and Slate toys only. Lab and Archive toys are out (decision 4).

Tom, 2026-12-06: "a report on the state of typescript porting and to determine which toys, esp larger ones -- benefit from modularizing to typescript so that our shared fx can be expanded as well".
Snapshot: 2026-12-06, main `e1578cdc`. A report: no change in a toy or in `shared/` here.

This file links two strands and does not repeat them:

- The port inventory: [typescript-complexity.md](typescript-complexity.md) (2026-12-01) and [ports.md](ports.md).
- The shared FX plans: [shared-kit.md](shared-kit.md) (2026-11-23) and [shared-modules.md](shared-modules.md) (2026-12-03).

## The finding in one paragraph

A split by part is the cheapest moment to write an FX part that takes arguments and reads no toy state.
The split recipe and its tools live in [../guides/split-toy.md](../guides/split-toy.md).
The TypeScript toys already hold such parts, but they spread by copy: Observatory copied Railgun's bloom, Flare stack copied Railgun's volume noise.
Meanwhile the shared FX plans stalled: of the twelve modules they name, only K3 lighting landed (as `shared/smoke.js`).
So two tracks grow `shared/`: lift the free parts the TypeScript toys already hold (Track A), and port the large FX toys to modules, then lift (Track B).

## 1. Port state

| Fact | Value |
|---|---|
| TypeScript toys | 21 of 172, about 90k lines in `src/` |
| Split by part | 9: railgun, observatory, cauldron, trainride, fidget, beer, fakecash, flarestack, salmonrun |
| One `main.ts` | 12: bismuth, dijkstra, eyes, foghorn, foil, kaleido, morpher, oilslick, putty, rain, tesseract, trails |
| Since the 12-01 snapshot | 5 more: bismuth, foil, kaleido, oilslick, tesseract. No port after 2026-12-02 |
| Open beans | `stimming-wvhi`: frame checks for 13 landed ports. `stimming-axje`: Zena. `stimming-k3u9`: TypeScript starter (draft) |
| S tier still in JavaScript | starchart, window, tornado, gasgiant, launch, scope, carwash, tarpwrap, broodsnijder, windfarm, jethover, albedo |
| New toys | The standard says a new toy starts in TypeScript. The toys added after 2026-11-29 (albedo, beiaard, koterij, wafer) are JavaScript. The Band 8 Slate toys come next |

Border Run (`benelux`) runs on the Train Ride bundle and owns no entry.

## 2. Shared FX state

| Fact | Value |
|---|---|
| TypeScript in `shared/` | The shell and the menu: `stim`, `intro`, `signal`, `signal-core`, `signal-tray`, `control-inspect`, `mobile`, `ui-motion`, `shell-types`. FX since 2026-12-06: `volnoise`, `three-post` |
| Older FX modules | Plain `.js`. 7 carry `// @ts-check`: atmosphere, clouds, noise, precipfield, smoke, sunmoon, tarp |
| Build for a shared `.ts` | Works today, by hand in four places: the `menuEntries` list in `tools/build.mjs`, the `include` list in `shared/tsconfig.json`, the `exclude` list in the root `tsconfig.json`, and `.gitignore` |
| GLSL in a shared `.ts` | Template strings only: the unbundled build has no `.glsl` loader |

Plan progress:

| Plan | Built | Not built |
|---|---|---|
| [shared-kit.md](shared-kit.md) | 1 K3 lighting, as `shared/smoke.js` (9 adopters, 0 px changed) | 2 WebGL2 fluid, 3 sparks and heat, 4 water v2, 5 post sweep (`bkCoc`, `dirt.js`), 6 wet glass wipe, 7 spectrum, 8 translucent, 9 fibre, 10 sky dome and stars |
| [shared-modules.md](shared-modules.md) | Phase 2 in part: `three-post.ts` (bloom, lens dirt, grade, depth of field) | three-kit, the rest of three-post (`createComposer`, `calmCap`), sdf, pbr, fluid, volume, samples |

The copies still grow:

| Copy | Folders today |
|---|---|
| Local `UnrealBloomPass` setup | 45 |
| Local `vec3 aces()` | 18 |
| `smin()` | 18 |
| 3D grid fluid (WebGL2 or three.js 0.170) | 10 toys, 17 files |
| Own K3 lighting beside `smoke.js` | 6 toys (beer has 4) |

## 3. Track A: lift from the TypeScript toys

No port is needed. Each source already takes its inputs as arguments, or nearly so.

| # | Module | Source (lines) | Feeds | Evidence |
|---|---|---|---|---|
| 1 | three.js bloom with lens dirt, grade, depth of field | Shared module built 2026-12-06 (`stimming-v8nb`). Railgun now uses its bloom pass and `FILM_GRADE` core; K2 effects and rung scaling stay local (`stimming-hvy3`, frame review pending). | three-post, `stimming-u5tu`, shared-kit 5 | The common bloom and base grade are shared; 45 other local bloom setups still wait |
| 2 | Volume noise bake | Done 2026-12-06: `shared/volnoise.ts` (`stimming-alwb`), from `flarestack/src/scene/volnoise.ts` | volume, `stimming-y6mo` | GLSL word for word with Railgun's bake. Copies to mothball, each in its toy's chat: `railgun/storms.js` `VOL_NOISE` with `railgun/src/fx/volnoise.ts` (96 cubed), `calaeno/trail.js` `bakeVol` |
| 3 | 2D stable fluid | `flarestack/src/sea/foamfluid.ts` (163); the K5 fluid in `oilslick/src/main.ts`. Compare and API draft: [fluid2d.md](fluid2d.md) (`stimming-3h78`). Marbling holds the same K5 passes word for word | fluid (2D) | The same pass set as Salmon run's `sim/fine.ts` (Lab, out of scope) |
| 4 | FFT ocean | `flarestack/src/sea/fft.ts` (170), `spectrum.ts` (92) | water v2 | Free; `spikewater.ts` reuses it |
| 5 | TSL kit: noise, ACES and grade, wet pane | `beer/src/shaders/noise.ts` (52), `wet.ts` (127), `beer/src/post/grade.ts` (44) | TSL twins of noise, output, grade, glassrain | Cauldron holds near copies |

Next in line: `flarestack/src/scene/tarp.ts` (246), `observatory/src/world/impostor.ts` (179).
Railgun's `fx/` and `clouds/` stay put: they read `state.ts` and the shared uniforms, and the clouds are guarded.

## 4. Track B: port to modules, then lift

Main shelf and Slate toys only. Rank weighs four things: FX families the kit lacks, the size of the port, shelf and tier, and whether the toy already has several files.

| # | Toy (shelf, tier) | Size | FX the split carves out |
|---|---|---|---|
| 1 | launch + fireworks (Main, S and A), as one pair. Split map: [launch-split.md](launch-split.md) (`stimming-cqe4`) | 2.6k + 3.4k lines, one inline script each | K2 sky, stars and haze; K6 sparks and the star shader (`shells`); water mirror; smoke train; 2D fluid; bicubic bloom; letterbox grade; depth of field |
| 2 | window (Main, S) | 6.6k lines, 7 files | Open sea reference; two-lobe HG cloud volumes; sky bake and hour table; wet-glass flow and wipe. Calaeno, Railgun's lab and Ascent already import its files |
| 3 | fruit (Main, A) | 4.8k lines, 28 files | Depth of field; translucency (`BEAD`); fibres (`fuzz.js`); mirror. Port step done 2026-12-06 (`stimming-stbf`); the split and lift steps are next |
| 4 | jethover (Slate, S) | 3.3k lines, TSL | `fire.js` plus marked additions: the hooks `fire.js` needs; `heat2d`; TSL heat bend |
| 5 | starchart (Main, S) | 11.5k lines, 24 files, XL | Raw WebGL2 K3 fluid; K3 lighting; lens dirt; AgX curve; the grain that Tarp wrap and Bread Machine copied. The largest port; a Star Chart chat is active now |
| 6 | frietkot (Main, A) | 4.0k lines | Light-shaft march; lit steam; rain curtains; SDF figures (Train Ride imports them) |
| 7 | tablecloth (Slate, A) | 3.8k lines | A three.js 0.170 port of `fire.js`; GTAO, bloom and grade chain |
| 8 | wreckingball (Slate) | 1.8k lines | The K3 template; sine-hash grade; sky dome |
| 9 | spark (Main) | 1.9k lines, TSL | Sparks; blackbody heat colour; TSL fluid |

Next: gasgiant, tornado, pool.

Large toys with a low FX yield: broodsnijder, shadyos, tvtree, domino, balloons, pop, soap, prism, scope.
Their size is UI, geometry or game logic, not FX. Port them for the types only, when a chat already works on them.

## 5. One toy, three commits

The standard keeps a port mechanical: "Adopt no shared module in the same commit" ([typescript.md](../standards/typescript.md)). So one toy goes in three steps, each its own commit.

```mermaid
flowchart LR
  A["1 Port<br/>one main.ts, same frame"] --> B["2 Split by part<br/>FX part takes arguments,<br/>imports no state.ts"]
  B --> C["3 Lift<br/>own bean, Tom's yes,<br/>FX lab card, same frame"]
  C --> S[("shared/")]
  T["Track A:<br/>TS toys with free parts"] --> C
```

1. Port: the current checklist in [typescript.md](../standards/typescript.md).
2. Split: by part of the toy. The FX part gets its inputs as arguments. It reads no `state.ts`, `tune.ts` or `setup.ts`.
3. Lift: a change in `shared/` needs its own bean and Tom's yes (hard rule 3). The module gets an FX lab card. The source toy proves the same frame first; other toys adopt it later, each in its own chat.

## 6. Open decisions for Tom

1. ~~May a new shared FX module be written in TypeScript?~~ Yes (Tom, 2026-12-06): [code-health.md](../code-health.md) decision 15, bean `stimming-mao1`.
2. Add the three-commit pattern (port, split, lift) to [typescript.md](../standards/typescript.md)?
3. ~~Which goes first: Track A item 1 or Track B item 1?~~ Track A item 1 (Tom, 2026-12-06: "Observatory post first"). Done: `stimming-v8nb`.
4. ~~Do the Lab toys count?~~ No: main shelf and Slate toys only (Tom, 2026-12-06: "focus on main menu and slate toys -- not lab or archive etc"). Forge and Steelworks leave Track B.

## Method

Three read-only sweeps on 2026-12-06: the 21 TypeScript toys, 32 large Main toys, and 31 Lab, Slate and Archive FX toys.
Counts are by toy folder. Workbenches, labs, `shared/`, `docs/` and generated bundles are left out.
"Near copy" means the source says it copied the file, or the function bodies match apart from imports and constants. Confirm each in the toy before a lift.
