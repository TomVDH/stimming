---
# stimming-swwu
title: 'The Drive: Commercial Drive from Broadway to Grandview Park, in segments'
status: draft
type: feature
priority: normal
created_at: 2026-12-28T01:38:41Z
updated_at: 2026-12-28T03:52:37Z
parent: stimming-1j4f
---

Tom, 2026-12-27: "here's a wild one -- I want the full stretch of the drive up until Grandview park -- big job -- we need to bean this -- and work in segments".

"The drive" is read as Commercial Drive, from the Commercial–Broadway block north to Grandview Park. No build before Tom ends the planning in his own words (AGENTS.md, rule 14).

## What it is (measured on OpenStreetMap data that is already on this Mac, 2026-12-27)

- From the north edge of the Commercial–Broadway block to William Street, the park's north side: about 1.1 km, 12 blocks.
- Cross streets from the south: North Grandview Highway, East 7th, 6th, 5th, 4th, 3rd, 2nd, 1st, Graveley, Grant, Kitchener, Charles, William.
- `eastvan/bake/raw/osm/drive02.json`, `east/e32.json` and `e33.json` hold the buildings and streets up to about latitude 49.2775, past the park.
- On the strip to the lanes stand about 160 buildings, and about 370 on the wider one. Only 8 of them have a height in this data, and 55 to 66 have a number of floors.
- The Drive runs almost straight north: it shifts about 15 m sideways over the whole length.
- The outline of Grandview Park was not found in this data.
- The city's open data (roofs, trees, poles, heights) was fetched for the Commercial–Broadway block only. The rest needs a download, and Tom's yes first.

## Segments (proposal)

| | From, to | Length | Its own thing |
|---|---|---|---|
| 0 | How a long street runs | – | A grey test strip: the light, the crowd and the traffic move along with the view |
| 1 | North Grandview Highway to East 5th | About 300 m | Joins the station block |
| 2 | East 5th to East 2nd | About 260 m | Small shop fronts; East 4th was the first real block of the East Van plan |
| 3 | East 2nd to Graveley | About 200 m | The big crossing at East 1st |
| 4 | Graveley to Kitchener | About 180 m | The middle of the shopping street |
| 5 | Kitchener to William | About 200 m | Grandview Park, and the end of the walk |

Each segment goes through the stages of the other places: grey, traffic, people, materials, green, lamps and rain. Tom looks after each.

## The hard part

The first estimate here, five times too much for one page, was wrong: it compared lengths, not ground.

| | Ground | Against the Commercial–Broadway block |
|---|---|---|
| To the lanes, 1.13 km x 110 m | About 12.5 ha | About 2.5 times |
| One more row of houses, 1.13 km x 200 m | About 23 ha | About 4.5 times |

One long place holds it. The segment in view stands in full detail, its neighbours in simple shapes, and the rest as a far outline.

| Part | Along the whole street | Follows the view |
|---|---|---|
| Streets, outlines of the houses, traffic | Yes | |
| The lamps' light and the soft light, worked out once | Try it: the grids get longer, not finer | If the graphics memory is too small |
| Bounced light: at most 16,384 probes in one picture | Try it: one probe every 7 m fits to the lanes | If it looks too coarse |
| The shadow map | | Yes: 1.1 km in one map gives cells of about 27 cm, too coarse |
| The crowd, the fronts, the trees | | Yes: full near the view, simple far off |

Segment 0 proves this in grey before any real building is drawn.

## Open questions for Tom

- [x] One long street that you travel along, or five blocks side by side in the Place tray? Tom, 2026-12-27: "One long street"
- [ ] How wide: the Drive with its shops and the lanes behind them (about 110 m), or one more row of houses on each side (about 200 m)? Proposal: to the lanes
- [ ] The way to travel: drag along the street, or ride with the trolleybus too?
- [ ] Shop names: none, as in the other places?

## Plan: how the street stays light

Measured on 2026-12-27. Node ran the Commercial–Broadway parts; the page ran a stand-in for the detailed street on the grey strip.
The first number here, 730 MB for five segments, was too high. It counted the trench's banks and gardens five times.

| Commercial–Broadway, what stands still | Corners | MB |
|---|---|---|
| Trees, bushes, undergrowth | 2.44 million | 97.6 |
| All the rest: houses, station, wires, lamps | 0.61 million | 24.3 |
| Together | 3.05 million | 122 |

The other 24 MB of the 146 are not in this count.
One street tree has 16,740 corners. One real front has 14,000 to 22,000.

| The same shapes, stored in another way | MB |
|---|---|
| Now: 40 bytes a corner, no index | 122 |
| 40 bytes, with an index | 73 |
| 20 bytes, with an index | 36 to 42 |

Stand-in for the whole street: 240 trees and 106 fronts, 1.9 million triangles.

| | Now: one mesh, 40 bytes | Pieces, 16 bytes, trees as copies | The same, simple shapes past 160 m |
|---|---|---|---|
| Memory | 229 MB | about 22 MB | 25 MB with both shapes |
| Triangles drawn, first view, with the 0.2 million of the strip | 2.11 million | 0.39 million | 0.37 million |
| Triangles drawn, view from 400 m | 2.11 million | 1.05 million | 0.38 million |
| Added to one picture, first view | 4.9 ms | 1.4 ms | 2.7 ms |
| Added to one picture, view from 400 m | 4.6 ms | 1.8 ms | 1.1 ms |

The times are the least of 14 forced pictures, 1008 by 752 pixels, on a busy Mac: rough numbers. The page draws the block two times a frame, and once more when the shadows move.
Packed and unpacked corners gave the same picture, but for 0.01% of the values, at edges.

Steps, in this order. Each is a change in the kit: agree with the Transit hub chat, and get Tom's yes (AGENTS.md, rule 3).

- [ ] 1. Pieces of 60 m along the street. What is out of view is not drawn. `parts.ts`, `weld()`. Before the materials of segment 1
- [ ] 2. Packed corners: 20 bytes and an index. Place in steps of 1 mm, and the colour in half floats, because tints go up to 5 and 8 bits spoil dark colours. `parts.ts`; also `cover.ts` and `skinOf()` in `shared/vehicles/trace.ts`, which read the places without the mesh's matrix. Before the materials of segment 1
- [ ] 3. Trees as copies of a few models. `trees.ts`, and `cut.ts` must read the copy's place. It saves the most. Before the green of segment 1
- [ ] 4. Simple shapes far off. The gain is small, so only when a measurement asks for it

The grey, the traffic and the people of segment 1 need none of these.

Open: the rays keep a table of triangles, 11 MB for Commercial–Broadway, and half of it is trees. Measure it on the street at the materials of segment 1.
The scripts stand in the shared notes folder, `drive-tools/`.

## The hills

Tom, 2026-12-27: "real altimetry on the drive too pls so like hill inclines etc". Plan and numbers: `stimming-8d97`.
