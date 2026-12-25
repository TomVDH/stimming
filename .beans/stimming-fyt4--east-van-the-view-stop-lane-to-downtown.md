---
# stimming-fyt4
title: 'East Van: the View stop, lane to downtown'
status: in-progress
type: feature
priority: normal
tags:
    - toy:eastvan
created_at: 2026-12-25T06:04:39Z
updated_at: 2026-12-25T06:33:39Z
---

Tom, 2026-12-24: "I want a continuation of east van alley -- its an osm height map etc view from between a lane looking at vancouver downtown".

Stop 6 of the East Van walk: from a back lane, west to the downtown towers and the North Shore mountains. Believable light, on shared modules only. Plan: `docs/plans/eastvan-view.md`.

- [x] Tom's yes to the data downloads (2026-12-24)
- [ ] Bake: `eastvan/data/view.bin`, 700 KB or less, with a node test
- [ ] Blockout: Tom judges the frame; the renderer is decided
- [ ] Light: the Hour control
- [ ] Weather: clouds, fog, rain
- [ ] Night city: windows, lamps, city glow
- [ ] Lane dressing
- [ ] Join the walk: stop 6, credits, Dev rows
- [ ] Finish: docs, reduced motion, idle sleep

## Notes

- The eye is Kingsway and Knight, bearing 322°, so the peaks stand behind the towers (Tom, 2026-12-24).
- Real ground there is flat. The lane stands on a 10 m crest and falls to it, so the roofs do not hide downtown.
- Building outlines come in map sectors. The public servers were overloaded: sectors mid0, mid1, mid3, far0 and end1 to end4 were missing at the first bake. Run `node eastvan/bake/view.mjs` again when they are in `eastvan/bake/raw/osm/`.
- Dev page: `eastvan/spike-view.html?dev`.
