# Out there: the space band

Status: active (Tom approved 2026-12-06) · Epic: `stimming-f492` · Decision: `stimming-l34l`

## Intent

Star Chart gets two sister toys on its build. The three share a series of their own.
Star Chart covers stars. Planetarium covers the Solar System's worlds, with moons as sub-views (plan: `docs/plans/planetarium.md`). Deep Field covers galaxies and larger, stranger things: clusters, lenses, voids, the cosmic web (plan: `docs/plans/deepfield.md`).

## Decisions (Tom, 2026-12-06)

| Question | Answer |
|---|---|
| Series | Out there (Dutch: Daarbuiten), a theme. The twelfth series |
| Members | Star Chart, Planetarium and Deep Field. Galaxy stays in After dark (Tom, 2026-12-06). Gas giant dive, Event horizon and Orbits stay where they are |
| Names | Star Chart keeps its name. Planetarium for planets. Deep Field for galaxies and beyond |
| Build | A shared catalog kit in strict TypeScript. Planetarium proves it. Deep Field comes next. Star Chart adopts it last |

## The shared parts

| Part | Today | In the band |
|---|---|---|
| Tray | `shared/signal-tray.ts`, Star Chart's ribbon (shared since 2026-11-28) | No change |
| Card | `starchart/card.js`, `card.css`, the `facts.js` record | `shared/catalog/card.ts`, `card.css`, `types.ts` |
| Article | `starchart/article.js`, `article.css` | `shared/catalog/article.ts`, `article.css` |
| Zoom rail | `starchart/rail.js`, `rail.css` | `shared/catalog/rail.ts`, `rail.css` |
| Turn clock | `starchart/clock.js`, `clock.css` | `shared/catalog/clock.ts`, `clock.css` |

The port keeps the logic. Only the star values become options: the compare body (the Sun, Earth, the Milky Way), the unit symbols, a figure slot on the card, and the card styles.
The renderer, the sound and the eggs stay in each toy. Star Chart's constellation (`sky.js`) goes in the card's figure slot.

## Beans and order

```mermaid
flowchart LR
  menu["gy43 Menu: Out there"]
  plan["gp9l Planetarium plan"] --> kit["2gks Catalog kit"]
  plan --> mvp["aenj Planetarium MVP"]
  kit --> mvp
  mvp --> deep["jld0 Deep Field"]
  mvp --> adopt["6ym9 Star Chart adopts the kit"]
```

| Bean | What | Where |
|---|---|---|
| `stimming-gy43` | `series.json` key `outthere`; `starchart` moves in; a series shot in `shared/series/shots.js` | Worktree and PR, `/code-review` before merge |
| `stimming-gp9l` | `docs/plans/planetarium.md`: roster, tap, zoom stops, renderer, MVP, compare body | Its own session, plan mode |
| `stimming-2gks` | The catalog kit. It lands with Planetarium's first commit | Main checkout, hunks only |
| `stimming-aenj` | Planetarium MVP in the Lab, TypeScript from the first commit | Its own session |
| `stimming-jld0` | Deep Field: a plan, then a Lab MVP | Its own session, after Planetarium |
| `stimming-6ym9` | Star Chart swaps its four modules for the kit. Same frame | Star Chart's session, main checkout |
| `stimming-ob15` | Study: a Star Chart port to WebGPU, and the compute features it buys | After the sisters |
| `stimming-bwzv` | Study: a perspective camera for Star Chart, a free orbit and the surface shot | After the sisters |

## Rules for the band

- One toy at a time (hard rule 5). Each new toy starts in the Lab (hard rule 6).
- The kit port starts only when `starchart/card.*`, `article.*`, `rail.*` and `clock.*` have no uncommitted edits.
- The sisters start muted. Sound layers come only when Tom names them.
- Both sisters take the S tier budget of hard rule 12 (Tom, 2026-12-06: "star chart as well as deep field can benefit from our most generous space allowances"). Tom sets `tier` in `toys.json` when each entry lands.
- Both sisters build on three.js 0.186.1 WebGPU and TSL, true 3D, with three's WebGL2 backend as the fallback. Star Chart stays on raw WebGL2.
- Far worlds (exoplanets) are out of Planetarium. Deep Field also shows Star Chart's far objects; Star Chart keeps its own copies for now.
- Article photos stream from Commons, as in Star Chart.
- Deep Field must look different from Galaxy. Its plan checks overlap with Star Chart's quasar and Sagittarius A*.

## Not in the band

- No change to Gas giant dive, Event horizon or Orbits.
- No rework of the shared tray.
- Menu icons are picked (Tom, 2026-12-06): Planetarium takes Limb, Deep Field takes Edge, both from `icons/spike/starchart-1/`. Emblems wait for Tom.
