---
# stimming-w4ls
title: 'Commercial–Broadway: plan only, no build (Vancouver diorama)'
status: draft
type: feature
created_at: 2026-12-25T10:52:17Z
updated_at: 2026-12-25T10:52:17Z
parent: stimming-1j4f
---

Planning only. No build. Parent rules apply (AGENTS.md hard rule 14).

## Source

- Tom, 2026-12-25: "we will have a couple of dioramas [...] let's make the next one a vancouver one -- waht do you suggest". From four places he picked "Commercial–Broadway".
- It is a sister of Transit hub (`transit/`): the same true-size, cut-open, PBR style.

Everything below the facts is a proposal for Tom to judge.

## The real place (facts, with their source)

| Fact | Source |
|---|---|
| The Expo Line runs on a raised guideway over East Broadway. The Millennium Line stops below the street, in the Grandview Cut | Wikipedia, Commercial–Broadway station |
| Platforms 1 and 2 lie in the cut. Platforms 3, 4 and 5 are raised. Platform 5 opened in 2019, so one track has a platform on both sides | the same |
| A footbridge over Broadway joins the two halves | the same |
| Opened 1985 (raised) and 2002 (in the cut), one station since 2009, rebuilt until 2019 | the same |
| Buses: 99 B-Line (bendy) and 9 on Broadway, 20 on Commercial Drive | the same |
| The cut runs from north-west to south-east. Commercial Drive and Broadway both cross it on bridges. The guideway curves over it, north of Broadway | OpenStreetMap, viewed 2026-12-25 |
| A freight railway lies in the cut beside the Millennium Line | OpenStreetMap; photographs |
| Trains: Mark I cars 12.7 m, six to a train; Mark II 17.35 m and Mark III 17 m, four to a train; Mark V 84.8 m with five cars. Linear motors, 650 V from side rails, no overhead wire | Wikipedia, SkyTrain rolling stock |
| The ground runs from 16 m to 36 m above the sea within 60 m of the station, so the cut is deeper than the 12 m (40 feet) of a 2009 blog. A big shop beside it stands at 33 m | City of Vancouver, 1-metre contours and building footprints, queried 2026-12-25 |

Not found yet: the width and height of the cars, the width of the cut, who runs trains on the freight track now.

## The scene (proposal)

- The streets, tracks, bridges, stations and heights follow the map. Buildings are simple masses at their true place and height, with plain shop fronts and no names (Tom chose the map; the simple buildings are a proposal).
- A block of about 170 by 170 m, cut open along the Grandview Cut, so the trench itself is the open face.
- Four levels: the raised guideway and its long glass station; the street with Broadway and the Drive; the footbridge between; the cut with the lower station, the freight track and its green banks.
- North Shore mountains far behind, in the haze.

## What moves (proposal)

- Upper line: short trains often, from both ways, with no driver. They lean into the curve over the cut.
- Lower line: trains slide out from under the Broadway bridge.
- Now and then a long, slow freight train fills the cut.
- Trolleybuses on their two wires, bendy B-Line buses with a long line of people, cars, cyclists on 10th Avenue.
- The crowd that changes trains: down the escalators, over the footbridge.

## What makes it Vancouver (proposal)

- Trolley wires over every corner, wood poles with transformers, signals on arms with yellow boxes, green blinking light at some crossings.
- Blackberry and ivy on the banks, cherry trees in the side streets, low shop fronts.
- Soft grey rain, wet asphalt, low cloud on the mountains. Blue dusk after rain as the best hour.
- No real operator, shop or maker names (rule 11).

## The one action (proposal)

- As in Transit hub: turn, tilt and zoom; the walls in the way open. The time of day and the weather are the settings.
- Open: a tap that calls the freight train.

## How it is built (three ways)

| Way | For | Against |
|---|---|---|
| A. A toy of its own, on parts that first move out of `transit/` into a shared diorama kit (recommended) | One copy of the light, the rays, the cut walls, the crowd and the wet street. The third diorama costs less | The kit comes first, and Transit hub must look the same after it |
| B. A second place inside Transit hub | No new folder, quick to start | One page with two cities; Transit hub grows and slows |
| C. Copy `transit/` and change it | Fastest first picture | Copies of effects, which AGENTS.md forbids |

Parts to move for A: block parts and materials (`grey.ts`, `skin.ts`), the distance field and light (`solid.ts`, `soft.ts`, `probes.ts`, `light.ts`, `rays.ts`, `shade.ts`), the puddle mirror and the rain (`puddle.ts`, `rain.ts`), the cut (`cut.ts`), the walkers (`routes.ts`, `crowd.ts`), the furniture and curbs. Each needs its own bean and Tom's yes.

## Shared modules it would use

| Need | Shared module |
|---|---|
| Cars, buses, bicycles | `shared/vehicles/` |
| Traffic | `shared/trafficsim.ts` |
| People | `shared/figures.ts` |
| Bounced light, traced shadows and mirrors | `shared/probegi.ts`, `shared/vehicles/trace.ts`, `mirror.ts` |
| Rain, wet ground, weather, time of day | `precipfield`, `wetground.ts`, `weather.js`, `daytime.js` |
| Mountains, haze, clouds | to check: the parts of East Van's View stop and Window seat |

New shared vehicles, each with its own bean: a SkyTrain (one Mark II or III first, Mark I later), a trolleybus with two poles, a freight locomotive and three kinds of wagon.

## Data

- The map: OpenStreetMap (ODbL) for streets, tracks and outlines. City of Vancouver open data (Open Government Licence) for buildings, trees, poles and heights.
- On disk already, git-ignored (`eastvan/bake/raw/`): the streets and buildings round the station from OpenStreetMap. The tracks are not in it. The height file there has cells of about 30 m, too coarse for a trench.

To fetch, all within 150 m of the station. Nothing is fetched before Tom's yes:

| What | Source | Size | Licence |
|---|---|---|---|
| Tracks, platforms, footbridges | OpenStreetMap, Overpass API | under 1 MB (a guess) | ODbL |
| Heights of the cut and the streets: 37 contour lines, 1 m apart | City of Vancouver, `elevation-contour-lines-1-metre-contours` | a few MB (a guess) | Open Government Licence |
| 53 buildings with heights | City of Vancouver, `building-footprints-2009` | under 1 MB (a guess) | the same |
| 151 street trees with kind and height | City of Vancouver, `public-trees` | under 1 MB (a guess) | the same |
| 76 lamp posts | City of Vancouver, `street-lighting-poles` | under 1 MB (a guess) | the same |

Not needed: the city's LiDAR (two tiles; its server refuses scripts) and the 1.91 GB height file. The contours give the shape of the cut. The building data is from 2009, before the platform of 2019, so the station itself comes from OpenStreetMap and photographs.

## Keep apart from

- East Van (toy-town look, pokes, the Drive at East 4th, about 700 m north).
- Transit hub (Belgian; trams and main-line trains).

## Risks

- The kit is real work before the first new picture.
- Leaves on the banks: many triangles, and shimmer from afar.
- A slanted cut and a curved guideway: the block parts of Transit hub are mostly square to the axes.
- Frame cost: Transit hub in heavy rain is near its limit already.

## Stages, for later (no build item)

1. Kit: move the parts out of Transit hub, with the same pictures before and after.
2. Grey block at true size: the cut, the streets, the guideway, both stations. Tom looks.
3. SkyTrain on both lines. Tom looks.
4. Streets: cars, trolleybuses, wires, people.
5. Materials, banks and trees.
6. Freight train, weather, dusk, mountains.

## Open questions for Tom

- [x] True to the map, or a free version of it? Tom, 2026-12-25: "True to the map".
- [ ] Way A, B or C? The kit first was put to Tom on 2026-12-25: "Not yet, keep planning".
- [x] Which year? Tom, 2026-12-25: "Today". Platform 5 and the glass hall stand; Mark II, III and V trains run, and one or two old Mark I trains (the last part is a proposal).
- [ ] Which side is the home view? Two rough sketches from the map went to Tom on 2026-12-25. Along the cut: from over the Broadway bridge, 24 m up, to the north-west, with the mountains behind (recommended). Across the cut: from over North Grandview Highway, 40 m up, to the south-west, with no mountains.
- [ ] Does a tap call the freight train?

## Planning checklist (no build item)

- [ ] Tom answers the open questions
- [ ] Sizes of the trains, the guideway and the cut from good sources
- [ ] Reference pictures gathered and named (public sources only)
- [ ] The kit scoped as its own bean, for Tom's yes
- [ ] Data list with sizes and licences, for Tom's yes
- [ ] Frame-cost estimate against `docs/stack.md`
- [ ] A staged plan in `docs/plans/`, only on Tom's word
- [ ] Tom ends the planning in his own words
