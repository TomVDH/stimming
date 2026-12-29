---
# stimming-fyt4
title: 'East Van: the View stop, lane to downtown'
status: in-progress
type: feature
priority: normal
tags:
    - toy:eastvan
created_at: 2026-12-25T06:04:39Z
updated_at: 2026-12-28T22:19:28Z
---

Tom, 2026-12-24: "I want a continuation of east van alley -- its an osm height map etc view from between a lane looking at vancouver downtown".

Stop 6 of the East Van walk: from a back lane, west to the downtown towers and the North Shore mountains. Believable light, on shared modules only. Plan: `docs/plans/eastvan-view.md`.

- [x] Tom's yes to the data downloads (2026-12-24)
- [x] Bake: `eastvan/data/view.bin`, 700 KB or less, with a node test
- [x] Blockout: Tom judges the frame; the renderer is decided (WebGPU)
- [x] Light: the Hour control
- [x] Weather: clouds, fog, rain
- [x] Night city: windows, lamps, city glow
- [x] Lane dressing
- [x] Join the walk: stop 6, "View", key 6, credits, Dev rows (2026-12-27)
- [x] Finish: docs, credits, reduced motion, idle rest (2026-12-27)

## Notes

- Dev page: `eastvan/spike-view.html?dev`.

- Tom, 2026-12-24: "we want a alleyway near the Drive -- and we want proper geography of vanvoucer represented with the mountains etc -- give us a top down".
- The eye stands in the real alley between Venables and Adanac, 190 m east of the Drive. A search of the alleys near the Drive found it: downtown stands at the alley's end, and the ground falls 33 m.
- From the Drive the mountains stand right of downtown, never behind it: towers at 262° to 293°, mountains from about 310°.
- The height of the apartment block on the right is a guess (3 floors, the usual count near the Drive). It decides how much of the mountains shows.
- Top-down map: `eastvan/spike-map.html`.

- Tom, 2026-12-25: "lets block out 1 through 5". Five spots by Boundary Road stand as blockouts beside the Drive one: `spike-view.html?spot=1` to `5`. Their places are in `SPOTS`, `eastvan/bake/view.mjs`.
- `eastvan/bake/vista.mjs` searches East Van's alleys for views. Houses 1 to 3 km from the five spots wait for more map tiles.

- Tom, 2026-12-25: "We want the Drive one I think -- but we'll take the tall tower off -- can we fictionalize the shot a little". The tower was 1717 Adanac Street (12 floors, OSM way 292247504); `drop` in `SPOTS.drive` leaves it out.

- Tom, 2026-12-25: "2 and Drive are my fave blocks". Spots 1, 3, 4 and 5 are out of the running.

- The search is complete: 25,662 spots on 3,005 alleys, 786 with a good view. The Drive view ranks 8 and spot 2 ranks 3. The top spot (Pandora and Franklin, at Nanaimo) is flat and stands at the alley's mouth, so it is weaker in 3D.

- Tom, 2026-12-25: "This research needs to be kept too. I am wanting to do a photography project on the alleys of east van". It stands in `docs/research/east-van-alleys/`.

- Tom, 2026-12-25: "Make the calendar". `eastvan/bake/calendar.mjs` writes the 2027 sun calendar to `docs/research/east-van-alleys/`. British Columbia keeps UTC-7 all year since 2026; Node's own zone data is older and still shifts the clock.

- Tom, 2026-12-25: the full alley index with a map is filed on the Desktop (East Van Alleys) and in iCloud Projects, MANUAL CREATIVE, Alleys of East Vancouver. `eastvan/bake/index.mjs` writes it. The View's alley is C3-04 to C3-08 and D3-04.

- [ ] When this branch lands on main, tell the Transit hub chat: its traced paint on WebGPU has to join `shared/vehicles/looks-tsl.ts`, which is on this branch only
- [x] Tom, 2026-12-28, picked "Merge, keep East Van off the site": `LOCAL_ONLY` in `tools/assemble-site.mjs` leaves the page out of the public build; the postcards stay (PR 254)
