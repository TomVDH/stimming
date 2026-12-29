---
# stimming-nrme
title: 'Caustic pool: first-wave review pass'
status: in-progress
type: feature
priority: normal
tags:
    - toy:pool
created_at: 2026-12-14T03:23:27Z
updated_at: 2026-12-26T11:47:17Z
parent: stimming-e74b
---

## Source
- Review: ____reviews/pool.json. Tom: "we want a pool variety totallying up to 10 -- diff decors"; "caustics themselvs need to be come shared FX module"; "retain the good shadng udring nighttime for the different pools"; "ensure the camera works a bit better and we can more flexibly orbit around".
- Master bean: stimming-e74b, section Caustic pool. Duplicates resolved: "Caustic pool paint and ink (the match was a painted beach ball)": checked, not a duplicate.
- Toy doc: none.

## Stock (what the toy has today)
| Area | What exists | Files |
|---|---|---|
| Look / render | Raw WebGL2, no three.js. One ray per pixel through deck, wall, water and tile. Height-field ripple sim (256 x 144, weak GPUs coarser). Mesh-warp caustics (area ratio) with dispersion. Foam field. A six-wave frozen relief (the swell) that drifts at 30 fps. Own day and night: sun, moon glow, stars, lamp light in the water. Petals, leaves, twigs and grit drawn as distance fields. | pool/src/main.ts (SWELL :486, CAUS_VS/FS :836-883, VIEW_FS :885, PETAL_FN :524) |
| Controls / bar / Dev rows | Bar v3. Tools Ball, Anvil, Kettlebell, Cut (keys 1 2 3 X). Pool choice Lap, Round, Bean (P). Time Day, Night (N). Rain switch (R). Clear (C). Space drops at random. Orbit by drag on deck or right-drag: yaw free, tilt 6 to 50 deg, zoom 0.4 to 1.5, arrows. No Dev rows. | pool/src/main.ts :14-50, :190-256, :2373-2560 |
| Sound | Tone.js voices on the shared audio kit: plop, sploosh, tick, gurgle, clank, slap; lapping and rain beds. Muted by default. | pool/src/main.ts :304-470 |
| Content (scenes, kinds, presets) | 3 pools (lane, plunge, lagoon), each a shape, depth and OKLCH palette. 3 thrown objects. 11 floaters (petals, leaves, twigs, grit). | pool/src/main.ts :74-118, :141-146 |
| Edu / annex / easter eggs | annex.json is empty ({}). No eggs. | pool/annex.json |

## Shared modules
| Module | Used now? | Copy in toy? (debt) | Dev rows? | Action |
|---|---|---|---|---|
| stim.js, intro.js | yes | no | n/a | keep |
| output.js | yes | no | group exists; toy shows none | show the Output group in Dev |
| caustics (none yet) | n/a | yes: CAUS_VS/FS is the only full version | none | new shared module and FX lab card, Pool as reference (own bean) |
| water.js (surface) | no | yes: SWELL (named a copy in shared-fx.md) | Water group exists | replace SWELL with the shared surface; extend water.js for a calm pool swell if it falls short (own bean) |
| seascape.ts, ocean.ts, waterscape.ts | no | no | n/a | not a fit: open sea, three.js |
| daytime.js | no | yes: own day/night mix, sun, moon, lamps | Daytime group exists | full shared day cycle replaces the Day/Night choice |
| sky.js / atmosphere.js | no | yes: own night sky (stars, moon glow) in VIEW_FS | Sky group exists | sky colour from the shared module at the chosen hour |
| precip.js, precipfield.js | no | no: rain is drops into the ripple sim, toy-specific | n/a | keep |
| signal-tray.js | no | no | n/a | object and pool tray |
| gobo.js | no | no | n/a | optional: leaf shadows on the deck for garden decors |
| devrows.js, fx-presets.js | no | no | n/a | follow the Film pattern (stimming-dagk) once its API lands |

## Findings
- Tom's asks (from the review):
  - "we want a pool variety totallying up to 10 -- diff decors"
  - "ToD too must follow shared modules ideally"
  - "see if we can have teh water surface be upgaredad or come in from new hsared modules"
  - "caustics themselvs need to be come shared FX module"
  - "PBR leaves and twigs -- have more variety of debris"
  - "have more variety of objects we can drop in -- incl thigns that dirty the water with paint etc etc"
  - "retain the good shadng udring nighttime for the different pools"
  - "allow a good object tray for hte objects and pool types"
  - "ensure the camera works a bit better and we can more flexibly orbit around"
- Own findings:
  - Context restore rebuilds the GL (pool/src/main.ts:2576). Other toys now stop after a lost context and start at 0.45 MP (Fibre lamp, Salt flat, Bubble ice). Pool has no such GPU safety.
  - pickSimSize treats every Intel GPU as weak by name (pool/src/main.ts:1371).
  - Floaters are flat SDF stencils with one tint per kind; there is no normal, roughness or wetness, so no PBR look (pool/src/main.ts:524-570, :1072-1090).
  - Tilt stops at 50 deg from straight down (pool/src/main.ts:191): no low view across the water.
  - Day and night are a 0/1 mix (pool/src/main.ts:1916); no hours between.
  - Every pool shares one shader with one shape switch; 10 decors in one VIEW_FS raise compile time and branch cost.
  - annex.json is empty.
  - The drift runs at 30 fps forever when motion is allowed (pool/src/main.ts:2262). It is by design, with reduced motion freezing it.
  - Other caustics users that the shared module can serve later: ice, snow, beer, aquarium, dewweb, leafshadows, chromatography.

## Dev plan
Order: fixes, then fidelity and PBR, then new content, then edu and easter eggs.
- [x] GPU safety: start at 0.45 MP, grow after clean frames, no rebuild after a lost context; drop the Intel-is-weak guess | S | toy-only | no
- [ ] Dev sheet: show the Output group via moduleRows; add each module group as it comes in | S | toy-only, on the Film API (stimming-dagk) | no
- [x] Shared caustics module and FX lab card, lifted from Pool's mesh-warp caustics, with a Dev rows group | L | shared (new bean) | yes
- [x] Pool calls the shared caustics; remove CAUS_VS/FS | M | toy-only | yes
- [ ] Shared water surface replaces SWELL (water.js, extended for a calm pool if needed) | M | shared (new bean) | yes
- [x] Full shared day cycle (daytime.js, sky): an hour control replaces Day/Night; keep the night lamp look per pool | M | toy-only, shared if daytime needs an extension | yes
- [ ] PBR floaters: leaves and twigs with normals, roughness and wet sheen; more debris kinds | M | toy-only | yes
- [x] Free orbit with limits: wider tilt down to a low view, smooth damping, a pan clamp | M | toy-only | yes
- [ ] 10 pools: villa, hotel rooftop, municipal, lido, natural rock, indoor spa, koi pond, fountain, kiddie pool, abandoned. Build in rounds of 2 or 3, each with its decor, shape, depth and night lamps | L | toy-only | yes
- [ ] Water dirtiers: paint, ink, mud, leaves, oil as a dye field the ripples carry | L | toy-only (shared if fluid2d is used) | yes
- [ ] More drop-in objects | M | toy-only | yes
- [ ] Tray for objects and pool types on signal-tray | M | toy-only, shared bean if the tray falls short | yes
- [ ] Annex: one card per pool kind and a caustics card | S | toy-only | yes

## Complexity
- Overall: XL. Two shared modules to build or extend, a shared day cycle, ten decors and a dye field in one raw WebGL2 toy.
- Risks: GPU cost and compile time of ten decors in one ray shader; shared changes in caustics, water.js and maybe daytime.js; overlap with the Koi pond toy bean (stimming-5l9k); the size budget is fine (218 KB now).
- Spike first? yes. What contract does a shared caustics module need so raw WebGL2 toys (pool, ice, snow) and three.js toys (beer, aquarium) can both use it?

## Open questions for Tom
1. Koi pond is one of the 10 pools, and a separate Koi pond toy (stimming-5l9k) is planned. Keep both?
2. Lap, Round and Bean: keep them as 3 of the 10 (municipal, villa, lido) or replace them?
3. The swell: extend water.js with a calm pool swell? seascape.ts and ocean.ts are open sea on three.js and do not fit.
4. Caustics: raw WebGL2 first with a three.js adapter later, or both at once?
5. Dirtiers: a dye field inside Pool, or the shared fluid2d module (not yet committed, another chat's)?

## Log
- 2026-12-13: stock taken, plan written.
- 2026-12-14: bar order step added (Tom's order rule).

## Queue (2026-12-23)

Tom: "Start Caustic pool". Do the beans in this order. Tick the row above when its bean closes.

1. `stimming-g724`: a safe start for the graphics chip
2. `stimming-pqkv`: a caustics module with an FX lab card, from Caustic pool
3. `stimming-vabu`: use the shared caustics
4. `stimming-uepg`: a freer camera, down to a low view across the water
5. `stimming-wl49`: the full day in place of Day and Night
6. `stimming-867q`: real leaves and twigs, and more kinds of debris
7. `stimming-f84y`: a tray, and more things to drop in
8. `stimming-ld64`: paint, ink, mud, leaves and oil in the water
9. `stimming-k6sa`: ten pools with different decors

Not in the queue yet: the shared water surface, the Output group in the Dev sheet, and the annex.
