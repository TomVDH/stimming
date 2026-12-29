# `edgecity/`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Edge City (three.js 0.170; Tom, 2026-12-06: "futuristic, more slab, more monolithic -- but also a little less mega than megacity"): a finished city of white slabs and monoliths.
- `city.js` is the door: `makeEdgeCity(U, keep, { seed, land, cores, shoreH, inlandH, ramp, plaza, megas, megaCone, fan, streets })` returns `group`, `u` (the Megacity's uniform set), `count`, `tris` and `lantern` (the place of the lattice's lantern).
- It uses the Megacity's street grid (`roads.js`) with its own districts, the Megacity's merger and shader (`protos.js`).
- With `streets` (polylines from a map, `[width, u0, v0, ...]` in grid metres), `web.js` replaces the grid: buildings line the streets and turn to face them, and towers stand at most seven times as tall as they are deep.
- Heights are low on the shore, rise inland, and peak at the `cores`.
- `models.js` holds the kinds, each a few plain boxes that never overlap: bar, slab, monolith, stepped, twin, podium, cantilever.
- Megastructures (Tom, 2026-12-06: "a mega structure here and there"): arch, sky slab, wall, lattice, 640 m to 1.15 km, each on a whole big block, 2.5 km apart, clear of the cores, inside `megaCone`.
- The lattice (Tom, 2026-12-06: "ziggurath is cheap -- take off -- hollow or structure with perforations is cooler") is a hollow tower whose four walls are punched through; it turns its long side to the camera (`FACING`), so the sky shows through its holes.
- At night (Tom, 2026-12-23) it shows lit rooms, red aircraft lamps and one lantern on top, as lamp boxes that carry their own colour.
- The grid's `fan` defaults to 3, wider than the Megacity's.
- A wall's red byte picks its glass: 1 ribbon windows, 2 full glazing; its green byte carries the building's tone, as white parts carry it in all three, so a shader can pick out a building.
- No traffic or props, and no other lamps on a street web.
- Albedo is the first user.
