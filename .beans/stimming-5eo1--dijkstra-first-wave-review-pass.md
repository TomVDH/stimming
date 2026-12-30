---
# stimming-5eo1
title: 'Dijkstra: first-wave review pass'
status: in-progress
type: feature
priority: normal
tags:
    - toy:dijkstra
created_at: 2026-12-14T03:24:32Z
updated_at: 2026-12-14T09:09:49Z
parent: stimming-e74b
---

## Source
- Review: ____reviews/dijkstra.json (2026-12-13, all areas ok). Tom: "find a way to bake some of the maps -- way too big -- we need to redo the waer shader -- and have the algo go far slower by default"; "it feels styale -- but this is great for scienece series"; "let's also rotate through at least 20 diff line glow colour etc effects -- from ratcical to skeumorphic, to toon, to explosive/apocapilty, to beautiful, to technical, to minimal".
- Master bean: stimming-e74b, section Dijkstra; Duplicates resolved: "Tray holds the five; add bidirectional Dijkstra".
- Toy doc: docs/toys/dijkstra.md
- Related beans, folded in here: stimming-kl8m (68 MB maps, preload warning), stimming-e94j (sound flag, no sound), stimming-x7ok (Dev rows).

## Stock (what the toy has today)
| Area | What exists | Files |
|---|---|---|
| Look / render | Raw WebGL2, a city at night from above. Area mask (roofs, water, green), instanced street capsules lit by one wave clock, nodes, path, pins, its own 5-level bloom, a final ground pass with water ripple and canopy noise. Four map kinds with own OKLCH heat ramps (`STYLES`): Streets, Cells, Circuit, Roots | `dijkstra/src/main.ts` (1973 lines), `dijkstra/index.html` |
| Controls / bar / Dev rows | Bar v3: Search stepper (Dijkstra, Districts, A*, Greedy, BFS, DFS, Two-way); Shuffle (S), Remap (M), Clear (C). Settings: Map, Tree, Glow, Quality, Reset. Gestures: click source, hold destination, drag pin, drag to jam (third stroke walls off), double tap blackout. No Dev rows | `src/main.ts:31-60`, `:1740-1960` |
| Sound | None. `toys.json` sets `sound: true`, so the Sound button does nothing (stimming-e94j) | `toys.json` |
| Content (scenes, kinds, presets) | 184 OpenStreetMap city grabs, 68 MB, delta-coded JSON; Remap flies to a random other city; no city picker, no city name shown. Shuffle drops two random pins only | `dijkstra/maps/`, `maps/fetch.py`, `src/main.ts:1618-1650`, `:1849` |
| Edu / annex / easter eggs | None. `annex.json` is empty; no info or article card | `dijkstra/annex.json` |

## Shared modules
| Module | Used now? | Copy in toy? (debt) | Dev rows? | Action |
|---|---|---|---|---|
| `stim.js`, `intro.js`, `gl.js` | Yes | No | n/a | Keep |
| `output.js` | Yes (`ouAces`, `ouSrgb`, `ouHash`) | Own dither (1/255 vs 0.012, kept on purpose) | No | Add Output group (stimming-x7ok) |
| `glow.js` (`bloomChain`, `GLOW`) | No | Yes: `DOWN_FS`, `UP_FS`, mips and ups (`src/main.ts:1000-1040`) | No | Move bloom onto `bloomChain`; Glow group in Dev; the Glow setting maps through `DEV_WIRES` |
| `noise.js` | No | Yes: `hash2`, `vhash`, `vnoise` (`src/main.ts:757`, `:1044`) | No | Swap for `NOISE_HASH`, `NOISE_VALUE` |
| `water.js` | No | Yes: top-down ripple in `FINAL_FS` (`src/main.ts:1081-1084`) | No | Redo water on `water.js`; a top-down call may need a module extension (shared bean, Tom's yes) |
| `signal-tray.js` | No | No | n/a | Algorithm tray, as Sorting (`sorting/algorithm-tray.js`) |
| `catalog/` card and article | No | No | n/a | Info and article card per algorithm; kit is the space band's today |
| `fx-presets.js` | No | No | n/a | Per-toy Glow and Water values go in `FX_PRESETS.dijkstra`, after Film's pattern (stimming-dagk) |

## Findings
- Tom's asks (from the review):
  - "find a way to bake some of the maps -- way too big"
  - "we need to redo the waer shader"
  - "have the algo go far slower by default"
  - "a better object tray for the different algos as well as an info and article card explaining them in similar simple english"
  - "we want a bit more interatiivty or play here -- it feels styale"
  - "shuffle needs to be more diverse and divergent"
  - "allow us t pick a city"
  - "redo the effect a little to be a bit more imrpessive"
  - "rotate through at least 20 diff line glow colour etc effects"
- Own findings:
  - The maps folder is 68 MB, 184 files: far past rule 12 (10 MB top). The doc says 179 grabs, 52 MB: stale (`docs/toys/dijkstra.md`, Files).
  - All five tray algorithms exist, and so does bidirectional Dijkstra ("Two-way", `src/main.ts:33`). The duplicates row "add bidirectional Dijkstra" is already done: the tray holds seven (five, Districts, Two-way).
  - Block roads exists (jam, wall, blackout). Start and end exist. Only "race two algorithms" is new play.
  - `index.html` preloads `maps/index.json`; the page reads it late, so Chrome warns each load (stimming-kl8m).
  - Sound flag true, no sound (stimming-e94j).
  - Bloom, noise and water are copies of `glow.js`, `noise.js`, `water.js`.
  - The flood speed is `speedK = 0.45` (`src/main.ts:26`); 4x slower is about 0.11.
  - Shuffle moves only the pins; it never changes the city, the search or the jams (`src/main.ts:1849`).
  - Remap picks a random city with no name on screen; the OSM credit is the only city text.
  - Explosive glow styles must keep `access.flash: none`: no strobes, no full-frame flashes.
  - Doc history says "Version: None set"; toys.json says 1.5.

## Dev plan
Order: fixes, then fidelity and PBR, then new content, then edu and easter eggs.
- [x] Bake 8 cities into a compact binary (quantised Int16 deltas), drop the other 176 grabs from the repo, keep `fetch.py` as the baker; target under 1.5 MB | M | toy-only | no
- [x] Remove the late preload; console clean (stimming-kl8m) | S | toy-only | no
- [ ] Sound: Tom picks build or `sound: false` (stimming-e94j) | S | toy-only | yes
- [x] Default flood speed about 4x slower (`speedK` 0.45 to 0.11) | S | toy-only | yes
- [ ] Bar order (Tom, 2026-12-14): actions now Shuffle, Remap, Clear; move to Remap, Clear, Shuffle so Shuffle sits last before the // | S | toy-only | Sonnet step | yes
- [ ] Bloom onto `glow.js` `bloomChain`; same frame at defaults | M | toy-only | yes
- [ ] Noise onto `noise.js` | S | toy-only | no
- [ ] Dev rows: Glow, Output, Water groups from `devrows.js`; values in `FX_PRESETS.dijkstra` after Film's API (stimming-x7ok, stimming-dagk) | M | toy-only | yes
- [ ] Water redo on `water.js`: reflected street light, ripple, bank glints | M | shared if `water.js` needs a top-down call (new bean) | yes
- [ ] More impressive flood front: a hot leading edge, sparks at crossings, the path's lock flare | M | toy-only | yes
- [ ] 20 line-glow styles, a Style choice, cycled by Shuffle | L | toy-only | yes
- [ ] City picker: the 8 cities by name, in Settings or the tray; the city name shows on arrival | S | toy-only | yes
- [ ] Shuffle diverse: new city or style or scenario (far pins, across water, through jams, a blackout) | M | toy-only | yes
- [ ] Algorithm tray on `signal-tray.js` (seven tiles), as Sorting | M | toy-only | yes
- [ ] Race two algorithms: two searches on one map, two colours, the first to lock wins | L | toy-only | yes
- [ ] Info card and article per algorithm, simple English, on the catalog kit | M | shared if the kit needs a maths-band variant (new bean) | yes

## Complexity
- Overall: L. Many asks but each is toy-local on a clean TypeScript base; the glow styles and the race are the large items.
- Risks: GPU cost of richer glow styles and a second search (fill rate at 4.2 MP budget); size budget once maps are baked; `water.js` and the catalog kit may need shared extensions; Film's presets API is not out yet.
- Spike first? No. The water look waits on one question: does `water.js` give a top-down surface.

## Open questions for Tom
1. The 8 cities: Antwerp, Amsterdam, Eixample (Barcelona grid), Paris Étoile (radial), Palmanova (star fort), Fes (medina maze), New York, Kyoto. 3.5 MB as JSON, about 1.2 MB packed. Keep, or swap any?
2. The 20 glow styles. Beautiful: Sodium night, Aurora, Bioluminescent tide, Lantern festival, Moonlit silver. Skeuomorphic: Neon tube, Filament string, Fibre optic, Lava flow. Toon: Ink and marker, Highlighter. Technical: Radar sweep, Thermal camera, Phosphor trace, Blueprint. Minimal: Hairline, Chalk. Explosive: Wildfire, Fuse burn. Radical: Glitch split. Keep, or swap any?
3. Sound: build a quiet hum and a lock chime, or set `sound: false`?
4. Race view: both searches on one map in two colours, or a split screen?
5. Info and article card: reuse the catalog kit (Star Chart's card) for the maths band?

## Log
- 2026-12-13: stock taken, plan written.

- 2026-12-13: Tom said go as proposed (8 cities, 20 styles). Maps baked to lossless varint .bin, 68 MB to 1.3 MB; preload removed; speedK 0.45 to 0.11.
