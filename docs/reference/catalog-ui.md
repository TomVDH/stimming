# The space band's UI: what each toy shows today

State on 2026-12-27 · Bean: `stimming-96qv` · Kit: `shared/catalog/` (Files row in `shared/AGENTS.md`) · Plan: `docs/plans/outthere.md`

Written by hand. Star Chart is the reference for the card and the article. Planetarium is the reference for the rail and the clock.
The UI updates start from this page: one visible change at a time, each with its own bean and Tom's look.

## The parts

| Part | Module | Star Chart | Planetarium | Deep Field |
|---|---|---|---|---|
| Card | `card.ts` | Yes, through `src/info.ts` | Yes, `src/ui/info.ts` | Yes, `src/ui/info.ts` |
| Article | `article.ts` | Yes | Yes | Yes |
| Zoom rail | `rail.ts` | Yes, with the deep stretch and ticks | Yes | Yes, a rail per object kind |
| Turn clock | `clock.ts` | Yes | Yes | Yes; none on the cosmic web |
| Size chart, sky figure | `marks.ts` | Both | The size chart | The size chart |
| Card's name burnt into the picture (`shared/burnin.ts`) | None yet | Yes, `src/burntname.ts`, intro style only (`stimming-ksja`) | No | No |
| Object switch, fade to black | `switch.ts` | Its own code | Its own code, the kit's source | Yes |
| Veil under the card | `veil.ts` | By the Card backdrop row | By the Card backdrop row | By the Card backdrop row |
| Object tray | The bar's ribbon tray (`shared/signal-tray.ts`) | Yes | Yes, with moons under their world | Yes |
| Bar | One `bar` spec to `initPage` | In `src/main.ts` | `src/ui/bar.ts` | `src/ui/bar.ts` |

## The card's options

| Option | Star Chart | Planetarium | Deep Field |
|---|---|---|---|
| Rows | distance, mass, radius, catalogue | radius, mass, distance | size, mass, distance, idea, from |
| Place on the type line | In brackets: (G2 V) | After a slash: / 3rd from the Sun | After a slash |
| Compare body | ☉ the Sun, on radius | ⊕ Earth, on radius | A drawn spiral, the Milky Way, on size |
| Figure | The constellation, on top | The orbit mark, under the name; its caption is the distance | The object's drawing, on top |
| Size chart | Under the name | In the radius row's place | Under the name |
| Symbol before the name | None | The planet's symbol | None |
| Name's colour | The bar's accent, the star's colour | The fact's colour | The fact's colour |

## The bar

| Button | Star Chart | Planetarium | Deep Field |
|---|---|---|---|
| Object | `star`, no key in the spec; S opens the chart | `world`, W or M | `object`, O |
| Filter | `filter`, F | `filter`, F | None; the probe camera stands under Dev |
| Turn | `turn`, T | `turn`, T; a long press holds the globe | `turn`, T; hidden on the cosmic web |
| Info | `info`, I | `info`, I | `info`, I |
| Step objects | [ and ] | [ and ] | [ and ] |
| Next zoom stop | L | L | L |

## Settings

| Row | Star Chart | Planetarium | Deep Field |
|---|---|---|---|
| Performance: Look, Battery saver, Detail | Yes | Yes | Yes |
| Card backdrop | Group Picture | Group Picture, with Lens | Group Picture |
| Card style | Under Dev, group Card | Under Dev, group Card | Under Dev, group Card |
| Sound rows | Choir, Rumble, Far hum | None | None |

## The zoom

| | Star Chart | Planetarium | Deep Field |
|---|---|---|---|
| Stops | Long lens, wide, full, then out to ×32 and the deep | The same four stops under Crest; Orbit is the default view | Long lens, wide, full, ×32; the web goes on to ×8192 |
| Code | In `src/main.ts` | `src/view/zoom.ts`, `rig.ts`, a port | `src/view/zoom.ts`, a copy of Star Chart's followers |
| Shared | No | No | No (bean `stimming-5pq0`: `shared/catalog/zoom.ts`) |

## Differences to settle

Each row is one candidate change. Tom picks; none is decided here.

| # | Difference | Open beans |
|---|---|---|
| 1 | The object button has three names and three keys: `star` (S), `world` (W, M), `object` (O) | |
| 2 | The place on the type line: brackets in Star Chart, a slash in the sisters | |
| 3 | The card's figure and size chart stand in different places in Planetarium | |
| 4 | Settled: Card backdrop under Picture and Card style under Dev in all three (`stimming-9r5y`) | |
| 5 | Settled: Deep Field shows the turn clock; the cosmic web shows no clock and no Turn (`stimming-lp3r`) | |
| 6 | Deep Field has no Filter button | |
| 7 | The zoom followers exist three times | `stimming-5pq0` |
| 8 | Settled for Deep Field: it fades to black through the kit's `switch.ts`. Open: Planetarium and Star Chart keep their own switch code | `stimming-m9at` |
| 9 | The accent tint per object: Star Chart only | `stimming-q2lg` |
| 10 | No links between the three toys | `stimming-iyea`, `stimming-n8kf` |
| 11 | The bar lives in `main.ts` in Star Chart and in `ui/bar.ts` in the sisters | |
